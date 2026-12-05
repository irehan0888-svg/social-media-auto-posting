import asyncio
from datetime import datetime
from app.worker import celery_app
from app.db.session import SessionLocal
from app.models.publishing import Post
from app.models.social import SocialAccount
from app.services.publishing_service import (
    publish_to_facebook,
    publish_to_instagram,
    publish_to_linkedin,
    publish_to_twitter,
)

@celery_app.task
def publish_post_task(post_id: int):
    """Background task executed by Celery worker to publish a scheduled post."""
    db = SessionLocal()
    try:
        post = db.query(Post).filter(Post.id == post_id).first()
        if not post:
            return {"status": "error", "message": "Post not found"}

        if post.status == "published":
            return {"status": "ignored", "message": "Post already published"}

        post.status = "publishing"
        db.commit()

        results = {}
        all_successful = True

        # Loop through connected social accounts attached to this post
        accounts = db.query(SocialAccount).filter(SocialAccount.id.in_(post.social_account_ids)).all()

        loop = asyncio.get_event_loop()

        for acc in accounts:
            res = {"status": "failed", "error": "Platform publisher not implemented"}

            if acc.platform == "facebook":
                res = loop.run_until_complete(
                    publish_to_facebook(acc.access_token, acc.platform_account_id, post.content)
                )
            elif acc.platform == "instagram":
                # Assuming first media file URL is provided
                image_url = "https://via.placeholder.com/1080"
                res = loop.run_until_complete(
                    publish_to_instagram(acc.access_token, acc.platform_account_id, post.content, image_url)
                )
            elif acc.platform == "linkedin":
                author_urn = f"urn:li:person:{acc.platform_account_id}"
                res = loop.run_until_complete(
                    publish_to_linkedin(acc.access_token, author_urn, post.content)
                )
            elif acc.platform in ["twitter", "x"]:
                res = loop.run_until_complete(
                    publish_to_twitter(acc.access_token, post.content)
                )

            results[acc.platform] = res
            if res.get("status") != "success":
                all_successful = False

        # Update final post status
        if all_successful and len(results) > 0:
            post.status = "published"
            post.published_at = datetime.utcnow()
        else:
            post.status = "failed"
            post.error_message = str(results)

        post.publish_history = results
        db.commit()
        return {"status": post.status, "details": results}

    except Exception as e:
        if 'post' in locals() and post:
            post.status = "failed"
            post.error_message = str(e)
            db.commit()
        return {"status": "error", "message": str(e)}
    finally:
        db.close()

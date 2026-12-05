import httpx
from typing import Dict, Any, List, Optional
from datetime import datetime

async def publish_to_facebook(
    access_token: str,
    page_id: str,
    message: str,
    media_urls: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Publish a post to Facebook Page using Graph API."""
    url = f"https://graph.facebook.com/v18.0/{page_id}/feed"

    payload = {
        "message": message,
        "access_token": access_token,
    }

    if media_urls and len(media_urls) > 0:
        # For simplicity, attaching link/photo
        payload["link"] = media_urls[0]

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(url, data=payload)
            data = res.json()
            if res.status_code == 200 and "id" in data:
                return {"status": "success", "post_id": data["id"], "platform": "facebook"}
            return {"status": "failed", "error": data.get("error", {}).get("message", "Publishing failed")}
        except Exception as e:
            return {"status": "failed", "error": str(e)}

async def publish_to_instagram(
    access_token: str,
    ig_user_id: str,
    caption: str,
    image_url: str,
) -> Dict[str, Any]:
    """Publish a photo post to Instagram Business account."""
    # Step 1: Create Container
    container_url = f"https://graph.facebook.com/v18.0/{ig_user_id}/media"
    container_payload = {
        "image_url": image_url,
        "caption": caption,
        "access_token": access_token,
    }

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(container_url, data=container_payload)
            data = res.json()
            if "id" not in data:
                return {"status": "failed", "error": data.get("error", {}).get("message", "Container creation failed")}

            container_id = data["id"]

            # Step 2: Publish Container
            publish_url = f"https://graph.facebook.com/v18.0/{ig_user_id}/media_publish"
            publish_payload = {
                "creation_id": container_id,
                "access_token": access_token,
            }

            res2 = await client.post(publish_url, data=publish_payload)
            data2 = res2.json()

            if "id" in data2:
                return {"status": "success", "post_id": data2["id"], "platform": "instagram"}
            return {"status": "failed", "error": data2.get("error", {}).get("message", "Publish failed")}
        except Exception as e:
            return {"status": "failed", "error": str(e)}

async def publish_to_linkedin(
    access_token: str,
    author_urn: str,  # e.g. "urn:li:person:12345" or "urn:li:organization:12345"
    text: str,
) -> Dict[str, Any]:
    """Publish a text share to LinkedIn using Share API."""
    url = "https://api.linkedin.com/v2/ugcPosts"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "X-Restli-Protocol-Version": "2.0.0",
        "Content-Type": "application/json",
    }

    payload = {
        "author": author_urn,
        "lifecycleState": "PUBLISHED",
        "specificContent": {
            "com.linkedin.ugc.ShareContent": {
                "shareCommentary": {"text": text},
                "shareMediaCategory": "NONE",
            }
        },
        "visibility": {
            "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
        }
    }

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(url, headers=headers, json=payload)
            data = res.json()
            if res.status_code == 201 and "id" in data:
                return {"status": "success", "post_id": data["id"], "platform": "linkedin"}
            return {"status": "failed", "error": data.get("message", "Publishing failed")}
        except Exception as e:
            return {"status": "failed", "error": str(e)}

async def publish_to_twitter(
    access_token: str,
    text: str,
) -> Dict[str, Any]:
    """Publish a Tweet using Twitter API v2."""
    url = "https://api.twitter.com/2/tweets"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    payload = {"text": text}

    async with httpx.AsyncClient() as client:
        try:
            res = await client.post(url, headers=headers, json=payload)
            data = res.json()
            if res.status_code == 201 and "data" in data and "id" in data["data"]:
                return {"status": "success", "post_id": data["data"]["id"], "platform": "twitter"}
            return {"status": "failed", "error": data.get("detail", "Publishing failed")}
        except Exception as e:
            return {"status": "failed", "error": str(e)}

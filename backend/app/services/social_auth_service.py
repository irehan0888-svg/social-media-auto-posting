import urllib.parse
from typing import Dict, Any, Optional
import httpx
from app.core.config import settings

# OAuth Configuration per Platform
OAUTH_CONFIG = {
    "facebook": {
        "auth_url": "https://www.facebook.com/v18.0/dialog/oauth",
        "token_url": "https://graph.facebook.com/v18.0/oauth/access_token",
        "user_info_url": "https://graph.facebook.com/v18.0/me?fields=id,name,picture,accounts{id,name,access_token}",
        "scopes": ["public_profile", "pages_show_list", "pages_read_engagement", "pages_manage_posts"],
    },
    "instagram": {
        "auth_url": "https://www.facebook.com/v18.0/dialog/oauth",
        "token_url": "https://graph.facebook.com/v18.0/oauth/access_token",
        "user_info_url": "https://graph.facebook.com/v18.0/me?fields=id,name,accounts{id,name,access_token,instagram_business_account{id,name,username,profile_picture_url}}",
        "scopes": ["public_profile", "pages_show_list", "instagram_basic", "instagram_content_publish"],
    },
    "linkedin": {
        "auth_url": "https://www.linkedin.com/oauth/v2/authorization",
        "token_url": "https://www.linkedin.com/oauth/v2/accessToken",
        "user_info_url": "https://api.linkedin.com/v2/userinfo",
        "scopes": ["openid", "profile", "w_member_social", "email"],
    },
    "twitter": {
        "auth_url": "https://twitter.com/i/oauth2/authorize",
        "token_url": "https://api.twitter.com/2/oauth2/token",
        "user_info_url": "https://api.twitter.com/2/users/me?user.fields=profile_image_url",
        "scopes": ["tweet.read", "tweet.write", "users.read", "offline.access"],
    },
    "pinterest": {
        "auth_url": "https://www.pinterest.com/oauth/",
        "token_url": "https://api.pinterest.com/v5/oauth/token",
        "user_info_url": "https://api.pinterest.com/v5/user_account",
        "scopes": ["boards:read", "pins:read", "pins:write", "user_accounts:read"],
    },
    "youtube": {
        "auth_url": "https://accounts.google.com/o/oauth2/v2/auth",
        "token_url": "https://oauth2.googleapis.com/token",
        "user_info_url": "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true",
        "scopes": ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"],
    },
}

def get_client_credentials(platform: str) -> tuple:
    """Get Client ID and Client Secret for a platform from config/env."""
    env_map = {
        "facebook": (getattr(settings, "FACEBOOK_APP_ID", ""), getattr(settings, "FACEBOOK_APP_SECRET", "")),
        "instagram": (getattr(settings, "INSTAGRAM_APP_ID", ""), getattr(settings, "INSTAGRAM_APP_SECRET", "")),
        "linkedin": (getattr(settings, "LINKEDIN_CLIENT_ID", ""), getattr(settings, "LINKEDIN_CLIENT_SECRET", "")),
        "twitter": (getattr(settings, "TWITTER_CLIENT_ID", ""), getattr(settings, "TWITTER_CLIENT_SECRET", "")),
        "pinterest": (getattr(settings, "PINTEREST_CLIENT_ID", ""), getattr(settings, "PINTEREST_CLIENT_SECRET", "")),
        "youtube": (getattr(settings, "GOOGLE_CLIENT_ID", ""), getattr(settings, "GOOGLE_CLIENT_SECRET", "")),
    }
    return env_map.get(platform, ("", ""))

def generate_auth_url(platform: str, redirect_uri: str, state: str) -> str:
    """Generate OAuth Authorization URL for a specific platform."""
    if platform not in OAUTH_CONFIG:
        raise ValueError(f"Unsupported platform: {platform}")

    client_id, _ = get_client_credentials(platform)
    config = OAUTH_CONFIG[platform]

    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": " ".join(config["scopes"]) if platform != "google" else " ".join(config["scopes"]),
        "state": state,
    }

    if platform == "youtube":
        params["access_type"] = "offline"
        params["prompt"] = "consent"
    elif platform == "twitter":
        params["code_challenge"] = "challenge"  # Simplified PKCE for Twitter v2
        params["code_challenge_method"] = "plain"

    return f"{config['auth_url']}?{urllib.parse.urlencode(params)}"

async def exchange_code_for_token(
    platform: str,
    code: str,
    redirect_uri: str,
) -> Dict[str, Any]:
    """Exchange authorization code for access token."""
    if platform not in OAUTH_CONFIG:
        return {"error": f"Unsupported platform: {platform}"}

    client_id, client_secret = get_client_credentials(platform)

    if not client_id or not client_secret:
        return {
            "error": f"{platform.capitalize()} credentials are not configured in system settings.",
            "requires_credentials": True
        }

    config = OAUTH_CONFIG[platform]

    payload = {
        "client_id": client_id,
        "client_secret": client_secret,
        "redirect_uri": redirect_uri,
        "grant_type": "authorization_code",
        "code": code,
    }

    if platform == "twitter":
        payload["code_verifier"] = "challenge"

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(config["token_url"], data=payload)
            response_data = response.json()

            if response.status_code != 200 or "access_token" not in response_data:
                return {
                    "error": response_data.get("error_description", response_data.get("error", "Token exchange failed"))
                }

            return response_data
        except Exception as e:
            return {"error": f"Connection error: {str(e)}"}

async def fetch_user_profile(platform: str, access_token: str) -> Dict[str, Any]:
    """Fetch user profile and accounts from the social platform API."""
    config = OAUTH_CONFIG.get(platform)
    if not config:
        return {"error": "Platform not supported"}

    headers = {"Authorization": f"Bearer {access_token}"}

    async with httpx.AsyncClient() as client:
        try:
            if platform in ["facebook", "instagram"]:
                res = await client.get(f"{config['user_info_url']}&access_token={access_token}")
            else:
                res = await client.get(config["user_info_url"], headers=headers)

            data = res.json()
            return data
        except Exception as e:
            return {"error": str(e)}

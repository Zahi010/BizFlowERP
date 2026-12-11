import os
import urllib.request
import urllib.error
import urllib.parse
from typing import Optional, Tuple

SUPABASE_URL = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "bizflow-documents").strip()


def is_supabase_storage_configured() -> bool:
    return bool(SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET)


def ensure_bucket_exists() -> None:
    """Creates the private Supabase Storage bucket if it does not exist."""
    if not is_supabase_storage_configured():
        return
    url = f"{SUPABASE_URL}/storage/v1/bucket"
    payload = f'{{"id": "{SUPABASE_STORAGE_BUCKET}", "name": "{SUPABASE_STORAGE_BUCKET}", "public": false}}'.encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        urllib.request.urlopen(req, timeout=10)
    except urllib.error.HTTPError as e:
        # 400 / 409 means bucket already exists
        if e.code not in (400, 409):
            raise


def upload_bytes_to_supabase(object_path: str, file_bytes: bytes, content_type: str = "application/octet-stream") -> Optional[str]:
    """Uploads bytes to Supabase Storage and returns 'supabase://<bucket>/<object_path>' or None if not configured."""
    if not is_supabase_storage_configured():
        return None
    ensure_bucket_exists()
    encoded_path = urllib.parse.quote(object_path.lstrip("/"))
    url = f"{SUPABASE_URL}/storage/v1/object/{SUPABASE_STORAGE_BUCKET}/{encoded_path}"
    req = urllib.request.Request(
        url,
        data=file_bytes,
        headers={
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
            "Content-Type": content_type or "application/octet-stream",
            "x-upsert": "true",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        if resp.status in (200, 201):
            return f"supabase://{SUPABASE_STORAGE_BUCKET}/{object_path.lstrip('/')}"
    return None


def download_bytes_from_supabase(storage_uri: str) -> Tuple[bytes, str]:
    """Downloads bytes from a 'supabase://<bucket>/<path>' URI."""
    if not storage_uri.startswith("supabase://"):
        raise ValueError("Invalid Supabase storage URI")
    rest = storage_uri[len("supabase://"):]
    bucket, _, obj_path = rest.partition("/")
    encoded_path = urllib.parse.quote(obj_path)
    url = f"{SUPABASE_URL}/storage/v1/object/{bucket}/{encoded_path}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
        },
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read(), resp.headers.get("Content-Type", "application/octet-stream")


def delete_from_supabase(storage_uri: str) -> None:
    """Deletes an object from Supabase Storage if it is a supabase:// URI."""
    if not is_supabase_storage_configured() or not storage_uri.startswith("supabase://"):
        return
    rest = storage_uri[len("supabase://"):]
    bucket, _, obj_path = rest.partition("/")
    encoded_path = urllib.parse.quote(obj_path)
    url = f"{SUPABASE_URL}/storage/v1/object/{bucket}/{encoded_path}"
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
            "apikey": SUPABASE_SERVICE_ROLE_KEY,
        },
        method="DELETE",
    )
    try:
        urllib.request.urlopen(req, timeout=10)
    except Exception:
        pass

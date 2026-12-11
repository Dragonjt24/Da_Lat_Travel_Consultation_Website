from dataclasses import dataclass
from typing import Protocol
from app.integrations.exceptions import ProviderNotConfigured
from pathlib import Path
from uuid import uuid4

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024

@dataclass(frozen=True)
class StoredObject:
    key: str; url: str

class StorageAdapter(Protocol):
    def upload(self, content: bytes, content_type: str, filename: str) -> StoredObject: ...
    def delete(self, key: str) -> None: ...

def validate_image(content: bytes, content_type: str) -> None:
    if content_type not in ALLOWED_IMAGE_TYPES: raise ValueError("Unsupported image type")
    if not content or len(content) > MAX_IMAGE_BYTES: raise ValueError("Invalid image size")

class UnconfiguredStorage:
    def upload(self, content, content_type, filename): raise ProviderNotConfigured("Storage is not configured")
    def delete(self, key): raise ProviderNotConfigured("Storage is not configured")

class LocalStorageAdapter:
    """Development storage; production should provide an object-storage adapter."""
    def __init__(self, root: str, public_base_url: str): self.root=Path(root).resolve(); self.public=public_base_url.rstrip('/'); self.root.mkdir(parents=True, exist_ok=True)
    def upload(self, content, content_type, filename):
        validate_image(content, content_type); ext=Path(filename).suffix.lower(); key=f"{uuid4()}{ext}"; target=(self.root/key).resolve()
        if self.root not in target.parents: raise ValueError("Invalid storage path")
        target.write_bytes(content); return StoredObject(key, f"{self.public}/{key}")
    def delete(self, key):
        target=(self.root/key).resolve()
        if self.root not in target.parents: raise ValueError("Invalid storage key")
        if target.exists(): target.unlink()

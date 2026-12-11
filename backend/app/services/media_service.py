from __future__ import annotations

import uuid
from pathlib import Path
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Account, Location, LocationImage, MediaAsset
from app.schemas.domain import LocationImageResponse
from app.services.exceptions import (
    InvalidLocationFilterError,
    LocationNotFoundError,
    OwnershipError,
)

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


class MediaService:
    def __init__(self, db: Session) -> None:
        self.db = db

    async def upload_location_image(
        self,
        *,
        location_id: UUID,
        file: UploadFile,
        account: Account,
        alt_text: str | None = None,
        is_primary: bool = False,
        is_ai_generated: bool = False,
    ) -> LocationImageResponse:
        loc = self.db.get(Location, location_id)
        if loc is None:
            raise LocationNotFoundError(location_id)

        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin and (account.supplier is None or loc.supplier_id != account.supplier.id):
            raise OwnershipError("hình ảnh địa điểm")

        content_type = (file.content_type or "").lower()
        if content_type not in ALLOWED_IMAGE_TYPES:
            raise InvalidLocationFilterError("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WebP")

        content = await file.read()
        size_bytes = len(content)
        if size_bytes == 0 or size_bytes > settings.MAX_UPLOAD_BYTES:
            raise InvalidLocationFilterError(
                f"Kích thước ảnh phải từ 1 byte đến {settings.MAX_UPLOAD_BYTES // (1024 * 1024)}MB"
            )

        base_dir = Path(settings.UPLOAD_DIR).resolve()
        location_dir = (base_dir / "locations" / str(location_id)).resolve()
        if not location_dir.is_relative_to(base_dir):
            raise InvalidLocationFilterError("Đường dẫn lưu trữ không hợp lệ")
        location_dir.mkdir(parents=True, exist_ok=True)

        ext = ALLOWED_IMAGE_TYPES[content_type]
        filename = f"{uuid.uuid4().hex}{ext}"
        target_path = (location_dir / filename).resolve()
        if not target_path.is_relative_to(location_dir):
            raise InvalidLocationFilterError("Tên tệp không hợp lệ")

        target_path.write_bytes(content)

        storage_key = f"locations/{location_id}/{filename}"
        public_url = f"/uploads/{storage_key}"

        if is_primary:
            existing_imgs = self.db.scalars(
                select(LocationImage).where(LocationImage.location_id == location_id)
            ).all()
            for img in existing_imgs:
                img.is_primary = False

        max_order = self.db.scalar(
            select(func.coalesce(func.max(LocationImage.display_order), -1)).where(
                LocationImage.location_id == location_id
            )
        )

        asset = MediaAsset(
            uploader_account_id=account.id,
            location_id=location_id,
            file_name=(file.filename or filename)[:255],
            mime_type=content_type,
            size_bytes=size_bytes,
            storage_key=storage_key,
            public_url=public_url,
            alt_text=alt_text or loc.name,
            is_ai_generated=is_ai_generated,
        )
        self.db.add(asset)

        loc_image = LocationImage(
            location_id=location_id,
            image_url=public_url,
            alt_text=alt_text or loc.name,
            is_primary=is_primary,
            is_ai_generated=is_ai_generated,
            display_order=int(max_order or 0) + 1,
        )
        self.db.add(loc_image)
        self.db.flush()
        return LocationImageResponse.model_validate(loc_image)

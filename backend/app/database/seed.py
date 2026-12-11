"""Idempotent seed script for DaLat_Travel PostgreSQL database.

Run explicitly: python -m app.database.seed
Marks sample records with is_sample=True and never seeds hardcoded admin credentials.
"""
from __future__ import annotations

import secrets
from datetime import time
from decimal import Decimal

from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import SessionLocal
from app.models import (
    Account,
    AccountRole,
    BusinessType,
    Location,
    LocationImage,
    LocationType,
    LocationTypeMapping,
    ProviderService,
    Review,
    Role,
    Supplier,
    Tourist,
)

password_hasher = PasswordHash.recommended()

ROLES = [
    ("TOURIST", "/tourists", "Khách du lịch sử dụng tìm kiếm, lưu địa điểm, đánh giá và AI"),
    ("SUPPLIER", "/providers", "Nhà cung cấp dịch vụ và quản lý địa điểm"),
    ("ADMIN", "/admin", "Quản trị viên phê duyệt và giám sát hệ thống"),
]

BUSINESS_TYPES = [
    ("Khu du lịch & Sinh thái", "Khu tham quan thiên nhiên, thác nước, đồi thông"),
    ("Cà phê & Không gian sáng tạo", "Quán cà phê ngắm cảnh, sân vườn, studio"),
    ("Ẩm thực & Chợ đêm", "Nhà hàng đặc sản, ẩm thực địa phương"),
    ("Lưu trú & Homestay", "Khách sạn, resort, homestay nghỉ dưỡng"),
]

LOCATION_TYPES = [
    ("Thiên nhiên & Ngắm cảnh", "Hồ, đồi thông, thác nước, điểm săn mây"),
    ("Cà phê & Check-in", "Quán cà phê view đồi, vườn hoa, không gian nghệ thuật"),
    ("Ẩm thực địa phương", "Đặc sản Đà Lạt, chợ đêm, quán ăn bản địa"),
    ("Văn hóa & Tâm linh", "Thiền viện, dinh thự, kiến trúc lịch sử"),
    ("Trải nghiệm & Phiêu lưu", "Xe trượt ống, chèo SUP, trekking"),
]

SAMPLE_LOCATIONS = [
    {
        "name": "Hồ Xuân Hương",
        "district": "Phường 1",
        "address": "Phường 1, Thành phố Đà Lạt, Lâm Đồng",
        "short_description": "Trái tim xanh giữa trung tâm Đà Lạt, lý tưởng dạo bộ buổi sáng và ngắm hoàng hôn.",
        "description": "[Dữ liệu mẫu] Hồ nước nhân tạo nổi tiếng nằm ngay trung tâm thành phố Đà Lạt, bao quanh bởi rừng thông và công viên hoa.",
        "price_min": Decimal("0"),
        "price_max": Decimal("60000"),
        "latitude": Decimal("11.9404190"),
        "longitude": Decimal("108.4422540"),
        "opening_time": time(0, 0),
        "closing_time": time(23, 59),
        "categories": ["Thiên nhiên & Ngắm cảnh"],
        "is_featured": True,
    },
    {
        "name": "Thung Lũng Tình Yêu",
        "district": "Phường 8",
        "address": "Số 7 Đường Mai Anh Đào, Phường 8, Đà Lạt",
        "short_description": "Khu du lịch sinh thái lãng mạn với đồi thông, vườn hoa và hồ Đa Thiện.",
        "description": "[Dữ liệu mẫu] Quần thể cảnh quan đồi thông và hồ nước nằm cách trung tâm Đà Lạt khoảng 5km về phía Bắc.",
        "price_min": Decimal("250000"),
        "price_max": Decimal("350000"),
        "latitude": Decimal("11.9776150"),
        "longitude": Decimal("108.4488320"),
        "opening_time": time(7, 0),
        "closing_time": time(17, 0),
        "categories": ["Thiên nhiên & Ngắm cảnh", "Trải nghiệm & Phiêu lưu"],
        "is_featured": True,
    },
    {
        "name": "Tiệm Cà Phê Túi Mơ To",
        "district": "Phường 11",
        "address": "Hẻm 31 Sào Nam, Phường 11, Đà Lạt",
        "short_description": "Quán cà phê vườn cúc họa mi nhìn ra thung lũng đèn lồng.",
        "description": "[Dữ liệu mẫu] Không gian nhà kính ấm áp, thưởng thức cà phê rang xay giữa vườn cúc họa mi và tầm nhìn đồi núi.",
        "price_min": Decimal("55000"),
        "price_max": Decimal("110000"),
        "latitude": Decimal("11.9562010"),
        "longitude": Decimal("108.4774120"),
        "opening_time": time(7, 45),
        "closing_time": time(21, 45),
        "categories": ["Cà phê & Check-in"],
        "is_featured": True,
    },
    {
        "name": "Đồi Chè Cầu Đất",
        "district": "Xã Trạm Hành",
        "address": "Thôn Trường Thọ, Xã Trạm Hành, Đà Lạt",
        "short_description": "Đồi chè xanh trải dài kết hợp săn mây bình minh và cánh đồng điện gió.",
        "description": "[Dữ liệu mẫu] Vùng nguyên liệu trà lâu đời ở độ cao 1.650m, điểm đón bình minh và săn mây lý tưởng.",
        "price_min": Decimal("0"),
        "price_max": Decimal("120000"),
        "latitude": Decimal("11.8321450"),
        "longitude": Decimal("108.5678910"),
        "opening_time": time(5, 0),
        "closing_time": time(17, 30),
        "categories": ["Thiên nhiên & Ngắm cảnh", "Cà phê & Check-in"],
        "is_featured": True,
    },
    {
        "name": "Thiền Viện Trúc Lâm & Hồ Tuyền Lâm",
        "district": "Phường 3",
        "address": "Đường Trúc Lâm Yên Tử, Phường 3, Đà Lạt",
        "short_description": "Không gian thanh tịnh trên núi Phượng Hoàng hướng mặt hồ Tuyền Lâm.",
        "description": "[Dữ liệu mẫu] Thiền viện lớn nằm giữa rừng thông bên hồ Tuyền Lâm, kết hợp tham quan cáp treo và chèo thuyền.",
        "price_min": Decimal("0"),
        "price_max": Decimal("100000"),
        "latitude": Decimal("11.9033510"),
        "longitude": Decimal("108.4352840"),
        "opening_time": time(5, 0),
        "closing_time": time(21, 0),
        "categories": ["Văn hóa & Tâm linh", "Thiên nhiên & Ngắm cảnh"],
        "is_featured": True,
    },
    {
        "name": "Chợ Đêm Đà Lạt",
        "district": "Phường 1",
        "address": "Đường Nguyễn Thị Minh Khai, Phường 1, Đà Lạt",
        "short_description": "Thiên đường ẩm thực đường phố với bánh tráng nướng, sữa đậu nành nóng.",
        "description": "[Dữ liệu mẫu] Điểm hẹn ẩm thực và mua sắm đặc sản về đêm sôi động nhất trung tâm thành phố.",
        "price_min": Decimal("30000"),
        "price_max": Decimal("200000"),
        "latitude": Decimal("11.9428410"),
        "longitude": Decimal("108.4369980"),
        "opening_time": time(17, 0),
        "closing_time": time(23, 30),
        "categories": ["Ẩm thực địa phương"],
        "is_featured": False,
    },
    {
        "name": "Thác Datanla",
        "district": "Phường 3",
        "address": "Quốc lộ 20, Đèo Prenn, Phường 3, Đà Lạt",
        "short_description": "Thác nước giữa rừng thông với hệ thống xe trượt ống xuyên rừng.",
        "description": "[Dữ liệu mẫu] Điểm du lịch trải nghiệm với thác nước nhiều tầng, máng trượt xuyên rừng và hoạt động leo thác.",
        "price_min": Decimal("80000"),
        "price_max": Decimal("250000"),
        "latitude": Decimal("11.9016740"),
        "longitude": Decimal("108.4494390"),
        "opening_time": time(7, 30),
        "closing_time": time(17, 0),
        "categories": ["Trải nghiệm & Phiêu lưu", "Thiên nhiên & Ngắm cảnh"],
        "is_featured": True,
    },
]


def seed_database(db: Session) -> dict[str, int]:
    counts = {"roles": 0, "business_types": 0, "location_types": 0, "locations": 0, "reviews": 0}

    role_map: dict[str, Role] = {}
    for name, path, desc in ROLES:
        role = db.scalar(select(Role).where(Role.name == name))
        if not role:
            role = Role(name=name, path=path, description=desc)
            db.add(role)
            db.flush()
            counts["roles"] += 1
        role_map[name] = role

    btype_map: dict[str, BusinessType] = {}
    for name, desc in BUSINESS_TYPES:
        bt = db.scalar(select(BusinessType).where(BusinessType.name == name))
        if not bt:
            bt = BusinessType(name=name, description=desc)
            db.add(bt)
            db.flush()
            counts["business_types"] += 1
        btype_map[name] = bt

    ltype_map: dict[str, LocationType] = {}
    for name, desc in LOCATION_TYPES:
        lt = db.scalar(select(LocationType).where(LocationType.name == name))
        if not lt:
            lt = LocationType(name=name, description=desc)
            db.add(lt)
            db.flush()
            counts["location_types"] += 1
        ltype_map[name] = lt

    # Sample supplier account (locked/demo sample; cannot login with hardcoded password)
    supplier_email = "sample-supplier@dalattravel.local"
    sup_acc = db.scalar(select(Account).where(Account.email == supplier_email))
    if not sup_acc:
        sup_acc = Account(
            email=supplier_email,
            password_hash=password_hasher.hash(secrets.token_urlsafe(24)),
            status="ACTIVE",
        )
        db.add(sup_acc)
        db.flush()
        db.add(AccountRole(account_id=sup_acc.id, role_id=role_map["SUPPLIER"].id))

    supplier = db.scalar(select(Supplier).where(Supplier.account_id == sup_acc.id))
    if not supplier:
        supplier = Supplier(
            account_id=sup_acc.id,
            name="[Dữ liệu mẫu] Đối tác Du lịch Cao Nguyên",
            contact_email=supplier_email,
            phone="02633820000",
            description="Nhà cung cấp mẫu phục vụ kiểm thử hệ thống DaLatTravel.",
            business_type_id=btype_map["Khu du lịch & Sinh thái"].id,
            status="ACTIVE",
        )
        db.add(supplier)
        db.flush()

    # Sample tourist account for sample review attribution
    tourist_email = "sample-tourist@dalattravel.local"
    tou_acc = db.scalar(select(Account).where(Account.email == tourist_email))
    if not tou_acc:
        tou_acc = Account(
            email=tourist_email,
            password_hash=password_hasher.hash(secrets.token_urlsafe(24)),
            status="ACTIVE",
        )
        db.add(tou_acc)
        db.flush()
        db.add(AccountRole(account_id=tou_acc.id, role_id=role_map["TOURIST"].id))

    tourist = db.scalar(select(Tourist).where(Tourist.account_id == tou_acc.id))
    if not tourist:
        tourist = Tourist(
            account_id=tou_acc.id,
            full_name="[Du khách mẫu] Minh Anh",
            language="vi",
        )
        db.add(tourist)
        db.flush()

    for item in SAMPLE_LOCATIONS:
        existing_loc = db.scalar(select(Location).where(Location.name == item["name"]))
        if existing_loc:
            continue
        loc = Location(
            supplier_id=supplier.id,
            name=item["name"],
            short_description=item["short_description"],
            address=item["address"],
            district=item["district"],
            description=item["description"],
            price_min=item["price_min"],
            price_max=item["price_max"],
            latitude=item["latitude"],
            longitude=item["longitude"],
            opening_time=item["opening_time"],
            closing_time=item["closing_time"],
            status="ACTIVE",
            is_featured=item["is_featured"],
            is_sample=True,
        )
        db.add(loc)
        db.flush()
        counts["locations"] += 1

        for cat_name in item["categories"]:
            lt = ltype_map.get(cat_name)
            if lt:
                db.add(LocationTypeMapping(location_id=loc.id, type_id=lt.id))

        image_map = {
            "Hồ Xuân Hương": "/images/dalat-hero.jpg",
            "Thung Lũng Tình Yêu": "/images/dalat-hero.jpg",
            "Tiệm Cà Phê Túi Mơ To": "/images/dalat-garden-cafe.jpg",
            "Đồi Chè Cầu Đất": "/images/dalat-tea-hills.jpg",
            "Thiền Viện Trúc Lâm & Hồ Tuyền Lâm": "/images/dalat-hero.jpg",
            "Chợ Đêm Đà Lạt": "/images/dalat-garden-cafe.jpg",
            "Thác Datanla": "/images/dalat-waterfall.jpg",
        }
        db.add(
            LocationImage(
                location_id=loc.id,
                image_url=image_map.get(loc.name, "/images/dalat-hero.jpg"),
                alt_text=f"Ảnh {loc.name}",
                is_primary=True,
                is_ai_generated=False,
                display_order=0,
            )
        )

        db.add(
            ProviderService(
                supplier_id=supplier.id,
                location_id=loc.id,
                name=f"Gói tham quan tiêu chuẩn - {loc.name}",
                description="[Dịch vụ mẫu] Vé vào cổng / hướng dẫn tham quan cơ bản.",
                price=item["price_min"] or Decimal("0"),
                unit="người",
                is_active=True,
            )
        )

        db.add(
            Review(
                tourist_id=tourist.id,
                location_id=loc.id,
                rating=5,
                comment="[Đánh giá mẫu thử nghiệm] Không khí trong lành, cảnh quan đặc trưng Đà Lạt.",
                status="VISIBLE",
                is_sample=True,
            )
        )
        counts["reviews"] += 1

    from app.core.config import settings
    from app.models import Administrator

    env_accounts = [
        ("ADMIN", settings.SEED_ADMIN_EMAIL.strip().lower(), settings.SEED_ADMIN_PASSWORD),
        ("SUPPLIER", settings.SEED_SUPPLIER_EMAIL.strip().lower(), settings.SEED_SUPPLIER_PASSWORD),
        ("TOURIST", settings.SEED_TOURIST_EMAIL.strip().lower(), settings.SEED_TOURIST_PASSWORD),
    ]
    for role_name, acc_email, acc_pw in env_accounts:
        if not acc_email or not acc_pw:
            continue
        existing = db.scalar(select(Account).where(Account.email == acc_email))
        if existing:
            continue
        new_acc = Account(
            email=acc_email,
            password_hash=password_hasher.hash(acc_pw),
            status="ACTIVE",
        )
        db.add(new_acc)
        db.flush()
        db.add(AccountRole(account_id=new_acc.id, role_id=role_map[role_name].id))
        if role_name == "ADMIN":
            db.add(Administrator(account_id=new_acc.id, full_name="Quản trị viên DaLatTravel"))
        elif role_name == "SUPPLIER":
            db.add(
                Supplier(
                    account_id=new_acc.id,
                    name="Dalat Pine Heritage Partner",
                    contact_email=acc_email,
                    phone="02633822342",
                    business_type_id=btype_map["Khu du lịch & Sinh thái"].id,
                    status="APPROVED",
                )
            )
        else:
            db.add(Tourist(account_id=new_acc.id, full_name="Du khách Đà Lạt", language="vi"))

    db.commit()
    return counts


if __name__ == "__main__":
    with SessionLocal() as session:
        inserted = seed_database(session)
        print(f"Seed completed: {inserted}")

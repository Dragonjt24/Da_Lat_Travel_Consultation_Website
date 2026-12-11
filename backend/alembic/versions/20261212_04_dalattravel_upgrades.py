"""Add bookmarks, provider services, media assets, audit logs, and location metadata.

Revision ID: 20261212_04
Revises: 20261211_03
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '20261212_04'
down_revision = '20261211_03'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Additive location & image metadata columns
    op.add_column('location', sa.Column('short_description', sa.String(length=400), nullable=True))
    op.add_column('location', sa.Column('district', sa.String(length=120), nullable=True))
    op.add_column('location', sa.Column('is_featured', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.add_column('location', sa.Column('is_sample', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.create_index('idx_location_district', 'location', ['district'], unique=False)
    op.create_index('idx_location_featured', 'location', ['is_featured'], unique=False)

    op.add_column('location_image', sa.Column('alt_text', sa.String(length=255), nullable=True))
    op.add_column('location_image', sa.Column('is_ai_generated', sa.Boolean(), server_default=sa.text('false'), nullable=False))

    op.add_column('reviews', sa.Column('is_sample', sa.Boolean(), server_default=sa.text('false'), nullable=False))

    op.add_column('ai_consultation', sa.Column('preferences_snapshot', postgresql.JSONB(astext_type=sa.Text()), nullable=True))

    # 1. Bookmark table (tourist favorites)
    op.create_table(
        'bookmark',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('tourist_id', sa.UUID(), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_bookmark_location', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['tourist_id'], ['tourist.id'], name='fk_bookmark_tourist', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('tourist_id', 'location_id', name='uq_bookmark_tourist_location'),
    )
    op.create_index('idx_bookmark_tourist', 'bookmark', ['tourist_id'], unique=False)
    op.create_index('idx_bookmark_location', 'bookmark', ['location_id'], unique=False)

    # 2. Provider services table
    op.create_table(
        'provider_service',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('supplier_id', sa.UUID(), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=True),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('price', sa.Numeric(precision=12, scale=2), server_default=sa.text('0'), nullable=False),
        sa.Column('unit', sa.String(length=50), server_default=sa.text("'lượt'::character varying"), nullable=False),
        sa.Column('is_active', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint('price >= 0', name='chk_provider_service_price'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_provider_service_location', ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['supplier_id'], ['supplier.id'], name='fk_provider_service_supplier', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_provider_service_supplier', 'provider_service', ['supplier_id'], unique=False)
    op.create_index('idx_provider_service_location', 'provider_service', ['location_id'], unique=False)

    # 3. Media assets table
    op.create_table(
        'media_asset',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('uploader_account_id', sa.UUID(), nullable=True),
        sa.Column('location_id', sa.UUID(), nullable=True),
        sa.Column('file_name', sa.String(length=255), nullable=False),
        sa.Column('mime_type', sa.String(length=100), nullable=False),
        sa.Column('size_bytes', sa.Integer(), nullable=False),
        sa.Column('storage_key', sa.Text(), nullable=False),
        sa.Column('public_url', sa.Text(), nullable=False),
        sa.Column('alt_text', sa.String(length=255), nullable=True),
        sa.Column('is_ai_generated', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint('size_bytes > 0', name='chk_media_asset_size'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_media_asset_location', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['uploader_account_id'], ['account.id'], name='fk_media_asset_account', ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_media_asset_location', 'media_asset', ['location_id'], unique=False)

    # 4. Audit log table for Admin monitoring
    op.create_table(
        'audit_log',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('actor_account_id', sa.UUID(), nullable=True),
        sa.Column('action', sa.String(length=100), nullable=False),
        sa.Column('target_type', sa.String(length=80), nullable=False),
        sa.Column('target_id', sa.String(length=80), nullable=True),
        sa.Column('metadata_json', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['actor_account_id'], ['account.id'], name='fk_audit_log_account', ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_audit_log_created_at', 'audit_log', ['created_at'], unique=False)
    op.create_index('idx_audit_log_action', 'audit_log', ['action'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_audit_log_action', table_name='audit_log')
    op.drop_index('idx_audit_log_created_at', table_name='audit_log')
    op.drop_table('audit_log')

    op.drop_index('idx_media_asset_location', table_name='media_asset')
    op.drop_table('media_asset')

    op.drop_index('idx_provider_service_location', table_name='provider_service')
    op.drop_index('idx_provider_service_supplier', table_name='provider_service')
    op.drop_table('provider_service')

    op.drop_index('idx_bookmark_location', table_name='bookmark')
    op.drop_index('idx_bookmark_tourist', table_name='bookmark')
    op.drop_table('bookmark')

    op.drop_column('ai_consultation', 'preferences_snapshot')
    op.drop_column('reviews', 'is_sample')
    op.drop_column('location_image', 'is_ai_generated')
    op.drop_column('location_image', 'alt_text')
    op.drop_index('idx_location_featured', table_name='location')
    op.drop_index('idx_location_district', table_name='location')
    op.drop_column('location', 'is_sample')
    op.drop_column('location', 'is_featured')
    op.drop_column('location', 'district')
    op.drop_column('location', 'short_description')

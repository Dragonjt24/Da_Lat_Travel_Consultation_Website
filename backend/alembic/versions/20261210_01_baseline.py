"""Baseline of the 17 existing DaLatTravel tables.

Only upgrade an empty database. Existing matching installations must stamp this
revision after backup and schema verification. Downgrade is deliberately blocked.
This frozen revision must not import live application models.
"""
from alembic import op, context
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '20261210_01'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    if not context.is_offline_mode():
        existing = set(sa.inspect(op.get_bind()).get_table_names()) - {'alembic_version'}
        if existing:
            raise RuntimeError('Baseline upgrade requires an empty database; verify and stamp an existing installation.')

    op.create_table(
        'account',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('password_hash', sa.Text(), nullable=False),
        sa.Column('status', sa.String(length=20), server_default=sa.text("'ACTIVE'::character varying"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("((status)::text = ANY ((ARRAY['PENDING'::character varying, 'ACTIVE'::character varying, 'LOCKED'::character varying, 'DELETED'::character varying])::text[]))", name='chk_account_status'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('email', name='uq_account_email'),
    )
    op.create_index('idx_account_status', 'account', ['status'], unique=False)

    op.create_table(
        'business_type',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('name', sa.String(length=80), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='business_type_name_key'),
    )

    op.create_table(
        'location_type',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('name', sa.String(length=80), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='location_type_name_key'),
    )

    op.create_table(
        'role',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('name', sa.String(length=50), nullable=False),
        sa.Column('path', sa.Text(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='role_name_key'),
    )

    op.create_table(
        'account_role',
        sa.Column('account_id', sa.UUID(), nullable=False),
        sa.Column('role_id', sa.UUID(), nullable=False),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['account_id'], ['account.id'], name='fk_account_role_account', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['role_id'], ['role.id'], name='fk_account_role_role', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('account_id', 'role_id'),
    )
    op.create_index('idx_account_role_role', 'account_role', ['role_id'], unique=False)

    op.create_table(
        'administrator',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('account_id', sa.UUID(), nullable=False),
        sa.Column('full_name', sa.String(length=150), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['account_id'], ['account.id'], name='fk_administrator_account', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('account_id', name='administrator_account_id_key'),
    )

    op.create_table(
        'supplier',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('account_id', sa.UUID(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('contact_email', sa.String(length=255), nullable=True),
        sa.Column('phone', sa.String(length=30), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('certificate_url', sa.Text(), nullable=True),
        sa.Column('website_url', sa.Text(), nullable=True),
        sa.Column('business_type_id', sa.UUID(), nullable=True),
        sa.Column('status', sa.String(length=20), server_default=sa.text("'PENDING'::character varying"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("((status)::text = ANY ((ARRAY['PENDING'::character varying, 'ACTIVE'::character varying, 'SUSPENDED'::character varying, 'INACTIVE'::character varying])::text[]))", name='chk_supplier_status'),
        sa.ForeignKeyConstraint(['account_id'], ['account.id'], name='fk_supplier_account', ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['business_type_id'], ['business_type.id'], name='fk_supplier_business_type', ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('account_id', name='supplier_account_id_key'),
    )
    op.create_index('idx_supplier_status', 'supplier', ['status'], unique=False)

    op.create_table(
        'tourist',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('account_id', sa.UUID(), nullable=False),
        sa.Column('full_name', sa.String(length=150), nullable=False),
        sa.Column('phone', sa.String(length=30), nullable=True),
        sa.Column('address', sa.Text(), nullable=True),
        sa.Column('language', sa.String(length=10), server_default=sa.text("'vi'::character varying"), nullable=False),
        sa.Column('avatar_url', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['account_id'], ['account.id'], name='fk_tourist_account', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('account_id', name='tourist_account_id_key'),
    )

    op.create_table(
        'location',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('supplier_id', sa.UUID(), nullable=True),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('address', sa.Text(), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('price_min', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('price_max', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('latitude', sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column('longitude', sa.Numeric(precision=10, scale=7), nullable=True),
        sa.Column('opening_time', sa.Time(), nullable=True),
        sa.Column('closing_time', sa.Time(), nullable=True),
        sa.Column('phone', sa.String(length=30), nullable=True),
        sa.Column('website_url', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=20), server_default=sa.text("'ACTIVE'::character varying"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("((latitude IS NULL) OR ((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric)))", name='chk_location_latitude'),
        sa.CheckConstraint("((longitude IS NULL) OR ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))", name='chk_location_longitude'),
        sa.CheckConstraint("((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'PENDING'::character varying, 'HIDDEN'::character varying])::text[]))", name='chk_location_status'),
        sa.CheckConstraint('(((price_min IS NULL) OR (price_min >= (0)::numeric)) AND ((price_max IS NULL) OR (price_max >= (0)::numeric)) AND ((price_min IS NULL) OR (price_max IS NULL) OR (price_max >= price_min)))', name='chk_location_price'),
        sa.ForeignKeyConstraint(['supplier_id'], ['supplier.id'], name='fk_location_supplier', ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_location_coordinates', 'location', ['latitude', 'longitude'], unique=False)
    op.create_index('idx_location_name', 'location', ['name'], unique=False)
    op.create_index('idx_location_status', 'location', ['status'], unique=False)
    op.create_index('idx_location_supplier', 'location', ['supplier_id'], unique=False)

    op.create_table(
        'plans',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('tourist_id', sa.UUID(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('total_cost', sa.Numeric(precision=14, scale=2), server_default=sa.text('0'), nullable=False),
        sa.Column('status', sa.String(length=20), server_default=sa.text("'DRAFT'::character varying"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'ACTIVE'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying])::text[]))", name='chk_plan_status'),
        sa.CheckConstraint('(end_date >= start_date)', name='chk_plan_dates'),
        sa.CheckConstraint('(total_cost >= (0)::numeric)', name='chk_plan_total_cost'),
        sa.ForeignKeyConstraint(['tourist_id'], ['tourist.id'], name='fk_plans_tourist', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_plans_dates', 'plans', ['start_date', 'end_date'], unique=False)
    op.create_index('idx_plans_tourist', 'plans', ['tourist_id'], unique=False)

    op.create_table(
        'preference',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('tourist_id', sa.UUID(), nullable=False),
        sa.Column('preferred_cuisine', sa.String(length=120), nullable=True),
        sa.Column('budget', sa.Numeric(precision=12, scale=2), nullable=True),
        sa.Column('duration_days', sa.Integer(), nullable=True),
        sa.Column('number_of_people', sa.Integer(), nullable=True),
        sa.Column('travel_type', sa.String(length=50), nullable=True),
        sa.Column('preferred_activities', postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'[]'::jsonb"), nullable=False),
        sa.Column('preferred_categories', postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'[]'::jsonb"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("(jsonb_typeof(preferred_activities) = 'array'::text)", name='chk_preference_activities_array'),
        sa.CheckConstraint("(jsonb_typeof(preferred_categories) = 'array'::text)", name='chk_preference_categories_array'),
        sa.CheckConstraint('((budget IS NULL) OR (budget >= (0)::numeric))', name='chk_preference_budget'),
        sa.CheckConstraint('((duration_days IS NULL) OR (duration_days > 0))', name='chk_preference_duration'),
        sa.CheckConstraint('((number_of_people IS NULL) OR (number_of_people > 0))', name='chk_preference_people'),
        sa.ForeignKeyConstraint(['tourist_id'], ['tourist.id'], name='fk_preference_tourist', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_preference_tourist', 'preference', ['tourist_id'], unique=False)

    op.create_table(
        'ai_consultation',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('tourist_id', sa.UUID(), nullable=False),
        sa.Column('preference_id', sa.UUID(), nullable=True),
        sa.Column('question', sa.Text(), nullable=False),
        sa.Column('response', sa.Text(), nullable=True),
        sa.Column('model_name', sa.String(length=100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['preference_id'], ['preference.id'], name='fk_ai_consultation_preference', ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['tourist_id'], ['tourist.id'], name='fk_ai_consultation_tourist', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_ai_consultation_tourist', 'ai_consultation', ['tourist_id'], unique=False)

    op.create_table(
        'location_image',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('image_url', sa.Text(), nullable=False),
        sa.Column('is_primary', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('display_order', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint('(display_order >= 0)', name='chk_location_image_order'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_location_image_location', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_location_image_location', 'location_image', ['location_id'], unique=False)

    op.create_table(
        'location_type_mapping',
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('type_id', sa.UUID(), nullable=False),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_location_type_location', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['type_id'], ['location_type.id'], name='fk_location_type_type', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('location_id', 'type_id'),
    )

    op.create_table(
        'planning_details',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('plan_id', sa.UUID(), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('visit_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=True),
        sa.Column('end_time', sa.Time(), nullable=True),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('cost', sa.Numeric(precision=12, scale=2), server_default=sa.text('0'), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('order_index', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.CheckConstraint('((start_time IS NULL) OR (end_time IS NULL) OR (end_time > start_time))', name='chk_planning_detail_time'),
        sa.CheckConstraint('(cost >= (0)::numeric)', name='chk_planning_detail_cost'),
        sa.CheckConstraint('(order_index >= 0)', name='chk_planning_detail_order'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_planning_details_location', ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['plan_id'], ['plans.id'], name='fk_planning_details_plan', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_planning_details_plan_date', 'planning_details', ['plan_id', 'visit_date', 'order_index'], unique=False)

    op.create_table(
        'reviews',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('tourist_id', sa.UUID(), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('rating', sa.SmallInteger(), nullable=False),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=20), server_default=sa.text("'VISIBLE'::character varying"), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint("((status)::text = ANY ((ARRAY['VISIBLE'::character varying, 'HIDDEN'::character varying, 'REPORTED'::character varying])::text[]))", name='chk_review_status'),
        sa.CheckConstraint('((rating >= 1) AND (rating <= 5))', name='chk_review_rating'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_reviews_location', ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['tourist_id'], ['tourist.id'], name='fk_reviews_tourist', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('tourist_id', 'location_id', name='uq_review_tourist_location'),
    )
    op.create_index('idx_reviews_location', 'reviews', ['location_id'], unique=False)
    op.create_index('idx_reviews_status', 'reviews', ['status'], unique=False)

    op.create_table(
        'ai_proposal',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('consultation_id', sa.UUID(), nullable=False),
        sa.Column('location_id', sa.UUID(), nullable=False),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('score', sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column('rank', sa.Integer(), nullable=False),
        sa.Column('is_accepted', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.CheckConstraint('((score IS NULL) OR ((score >= (0)::numeric) AND (score <= (100)::numeric)))', name='chk_ai_proposal_score'),
        sa.CheckConstraint('(rank > 0)', name='chk_ai_proposal_rank'),
        sa.ForeignKeyConstraint(['consultation_id'], ['ai_consultation.id'], name='fk_ai_proposal_consultation', ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['location_id'], ['location.id'], name='fk_ai_proposal_location', ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('consultation_id', 'location_id', name='uq_ai_proposal_consultation_location'),
    )
    op.create_index('idx_ai_proposal_consultation', 'ai_proposal', ['consultation_id'], unique=False)
    op.create_index('idx_ai_proposal_location', 'ai_proposal', ['location_id'], unique=False)


def downgrade() -> None:
    raise RuntimeError("Baseline downgrade is disabled: it would delete application tables and data.")

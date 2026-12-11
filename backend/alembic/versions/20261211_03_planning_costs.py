"""Add AI itinerary day/time/cost fields and planning cost helpers.

Revision ID: 20261211_03
Revises: 20261211_02
"""
from alembic import op
import sqlalchemy as sa

revision = '20261211_03'
down_revision = '20261211_02'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('ai_proposal', sa.Column('day_number', sa.Integer(), server_default=sa.text('1'), nullable=False))
    op.add_column('ai_proposal', sa.Column('estimated_cost', sa.Numeric(precision=12, scale=2), server_default=sa.text('0'), nullable=False))
    op.add_column('ai_proposal', sa.Column('start_time', sa.Time(), nullable=True))
    op.add_column('ai_proposal', sa.Column('end_time', sa.Time(), nullable=True))
    op.add_column('ai_proposal', sa.Column('session_period', sa.String(length=20), nullable=True))
    op.create_check_constraint('chk_ai_proposal_day', 'ai_proposal', 'day_number >= 1')
    op.create_check_constraint('chk_ai_proposal_cost', 'ai_proposal', 'estimated_cost >= 0')


def downgrade() -> None:
    op.drop_constraint('chk_ai_proposal_cost', 'ai_proposal', type_='check')
    op.drop_constraint('chk_ai_proposal_day', 'ai_proposal', type_='check')
    op.drop_column('ai_proposal', 'session_period')
    op.drop_column('ai_proposal', 'end_time')
    op.drop_column('ai_proposal', 'start_time')
    op.drop_column('ai_proposal', 'estimated_cost')
    op.drop_column('ai_proposal', 'day_number')

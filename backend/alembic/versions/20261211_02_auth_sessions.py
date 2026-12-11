"""Add refresh_token_session and account lockout/token version columns.

Revision ID: 20261211_02
Revises: 20261210_01
"""
from alembic import op
import sqlalchemy as sa

revision = '20261211_02'
down_revision = '20261210_01'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('account', sa.Column('failed_login_count', sa.Integer(), server_default=sa.text('0'), nullable=False))
    op.add_column('account', sa.Column('locked_until', sa.DateTime(timezone=True), nullable=True))
    op.add_column('account', sa.Column('last_login_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('account', sa.Column('token_version', sa.Integer(), server_default=sa.text('1'), nullable=False))

    op.create_table(
        'refresh_token_session',
        sa.Column('id', sa.UUID(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('account_id', sa.UUID(), nullable=False),
        sa.Column('token_hash', sa.String(length=128), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('revoked_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('replaced_by', sa.UUID(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
        sa.ForeignKeyConstraint(['account_id'], ['account.id'], name='fk_refresh_session_account', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('idx_refresh_session_account', 'refresh_token_session', ['account_id'], unique=False)
    op.create_index('idx_refresh_session_hash', 'refresh_token_session', ['token_hash'], unique=False)


def downgrade() -> None:
    op.drop_index('idx_refresh_session_hash', table_name='refresh_token_session')
    op.drop_index('idx_refresh_session_account', table_name='refresh_token_session')
    op.drop_table('refresh_token_session')
    op.drop_column('account', 'token_version')
    op.drop_column('account', 'last_login_at')
    op.drop_column('account', 'locked_until')
    op.drop_column('account', 'failed_login_count')

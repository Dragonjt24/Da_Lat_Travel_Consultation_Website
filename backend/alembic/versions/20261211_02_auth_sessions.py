"""Add authentication lockout and refresh-token rotation state."""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "20261211_02"
down_revision = "20261210_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("account", sa.Column("failed_login_count", sa.Integer(), server_default=sa.text("0"), nullable=False))
    op.add_column("account", sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True))
    op.add_column("account", sa.Column("token_version", sa.Integer(), server_default=sa.text("0"), nullable=False))
    op.add_column("account", sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True))
    op.create_check_constraint("chk_account_failed_login_count", "account", "failed_login_count >= 0")
    op.create_table(
        "refresh_token_session",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("account_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("token_hash", sa.Text(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("replaced_by", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["account_id"], ["account.id"], name="fk_refresh_token_account", ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["replaced_by"], ["refresh_token_session.id"], name="fk_refresh_token_replaced_by", ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("token_hash", name="uq_refresh_token_hash"),
    )
    op.create_index("idx_refresh_token_account", "refresh_token_session", ["account_id"])


def downgrade() -> None:
    op.drop_index("idx_refresh_token_account", table_name="refresh_token_session")
    op.drop_table("refresh_token_session")
    op.drop_constraint("chk_account_failed_login_count", "account", type_="check")
    for column in ("last_login_at", "token_version", "locked_until", "failed_login_count"):
        op.drop_column("account", column)

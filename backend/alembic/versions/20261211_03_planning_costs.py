"""Add planning budget and estimated/actual cost separation."""
from alembic import op
import sqlalchemy as sa

revision = "20261211_03"
down_revision = "20261211_02"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("plans", sa.Column("budget", sa.Numeric(14, 2), nullable=True))
    op.create_check_constraint("chk_plans_budget", "plans", "budget IS NULL OR budget >= 0")
    op.add_column("planning_details", sa.Column("estimated_cost", sa.Numeric(12, 2), server_default=sa.text("0"), nullable=False))
    op.add_column("planning_details", sa.Column("actual_cost", sa.Numeric(12, 2), nullable=True))
    op.create_check_constraint("chk_planning_detail_estimated_cost", "planning_details", "estimated_cost >= 0")
    op.create_check_constraint("chk_planning_detail_actual_cost", "planning_details", "actual_cost IS NULL OR actual_cost >= 0")


def downgrade() -> None:
    op.drop_constraint("chk_planning_detail_actual_cost", "planning_details", type_="check")
    op.drop_constraint("chk_planning_detail_estimated_cost", "planning_details", type_="check")
    op.drop_column("planning_details", "actual_cost")
    op.drop_column("planning_details", "estimated_cost")
    op.drop_constraint("chk_plans_budget", "plans", type_="check")
    op.drop_column("plans", "budget")

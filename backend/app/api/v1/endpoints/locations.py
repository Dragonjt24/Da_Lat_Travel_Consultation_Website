from fastapi import APIRouter, Depends, HTTPException, status
from typing import List

from sqlalchemy.orm import Session

router = APIRouter()


@router.get("/")
def list_locations():
    return {"message": "List-locations do it later"}

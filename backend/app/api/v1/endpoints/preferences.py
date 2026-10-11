from fastapi import APIRouter

router = APIRouter()


@router.get("/")
def list_preferences():
    return {"message": "List-preferences do it later"}

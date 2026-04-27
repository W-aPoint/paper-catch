from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import EmailSetting, ProviderSetting
from app.schemas.common import EmailSettingIn, EmailSettingOut, ProviderSettingIn, ProviderSettingOut
from app.services.easyscholar_client import EasyScholarClient
from app.services.email_service import send_email
from app.services.journal_metrics import upsert_journal_metric

router = APIRouter()


@router.get("/providers", response_model=list[ProviderSettingOut])
def list_providers(db: Session = Depends(get_db)):
    return db.scalars(select(ProviderSetting)).all()


@router.get("/providers/{provider_name}", response_model=ProviderSettingOut)
def get_provider(provider_name: str, db: Session = Depends(get_db)):
    setting = db.scalar(select(ProviderSetting).where(ProviderSetting.provider_name == provider_name))
    if not setting:
        if provider_name not in {"pubmed", "wos", "easyscholar"}:
            raise HTTPException(status_code=404, detail="Provider setting not found")
        setting = ProviderSetting(provider_name=provider_name, api_url=None, api_key="", enabled=True)
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return setting


@router.put("/providers/{provider_name}", response_model=ProviderSettingOut)
def upsert_provider(provider_name: str, payload: ProviderSettingIn, db: Session = Depends(get_db)):
    if provider_name != payload.provider_name:
        raise HTTPException(status_code=400, detail="provider_name in path and body must match")
    setting = db.scalar(select(ProviderSetting).where(ProviderSetting.provider_name == provider_name))
    if not setting:
        setting = ProviderSetting(provider_name=provider_name)
        db.add(setting)
    setting.api_url = payload.api_url
    setting.api_key = payload.api_key
    setting.enabled = payload.enabled
    db.commit()
    db.refresh(setting)
    return setting


@router.get("/email", response_model=EmailSettingOut | None)
def get_email_setting(db: Session = Depends(get_db)):
    setting = db.scalar(select(EmailSetting).order_by(EmailSetting.id.desc()))
    if not setting:
        return None
    return EmailSettingOut(
        id=setting.id,
        sender_email=setting.sender_email,
        receiver_email=setting.receiver_email,
        enabled=setting.enabled,
        has_sender_auth_code=bool(setting.sender_auth_code),
        updated_at=setting.updated_at,
    )


@router.put("/email", response_model=EmailSettingOut)
def upsert_email_setting(payload: EmailSettingIn, db: Session = Depends(get_db)):
    setting = db.scalar(select(EmailSetting).order_by(EmailSetting.id.desc()))
    if not setting:
        if not payload.sender_auth_code:
            raise HTTPException(status_code=400, detail="sender_auth_code is required for first-time email setup")
        setting = EmailSetting(
            sender_email=payload.sender_email,
            sender_auth_code=payload.sender_auth_code,
            receiver_email=payload.receiver_email,
        )
        db.add(setting)
    setting.sender_email = str(payload.sender_email)
    if payload.sender_auth_code:
        setting.sender_auth_code = payload.sender_auth_code
    setting.receiver_email = str(payload.receiver_email)
    setting.enabled = payload.enabled
    db.commit()
    db.refresh(setting)
    return EmailSettingOut(
        id=setting.id,
        sender_email=setting.sender_email,
        receiver_email=setting.receiver_email,
        enabled=setting.enabled,
        has_sender_auth_code=bool(setting.sender_auth_code),
        updated_at=setting.updated_at,
    )


@router.post("/email/test")
def test_email(payload: EmailSettingIn, db: Session = Depends(get_db)):
    saved = db.scalar(select(EmailSetting).order_by(EmailSetting.id.desc()))
    auth_code = payload.sender_auth_code or (saved.sender_auth_code if saved else "")
    if not auth_code:
        raise HTTPException(status_code=400, detail="sender_auth_code is required to test email")
    return send_email(
        str(payload.sender_email),
        auth_code,
        str(payload.receiver_email),
        "[Paper Catch] 邮件测试",
        "如果你收到这封邮件，说明 Paper Catch 邮件通知已经配置成功。",
    )


@router.post("/providers/easyscholar/test")
async def test_easyscholar(journal: str = "Nature", issn: str | None = None, db: Session = Depends(get_db)):
    setting = db.scalar(select(ProviderSetting).where(ProviderSetting.provider_name == "easyscholar"))
    if not setting or not setting.api_key:
        raise HTTPException(status_code=400, detail="EasyScholar API Key is required")
    payload = await EasyScholarClient(setting.api_url, setting.api_key).lookup_journal(journal, issn)
    if not payload or payload.get("code") != 200:
        raise HTTPException(status_code=400, detail=(payload or {}).get("msg", "EasyScholar request failed"))
    if payload:
        upsert_journal_metric(db, payload, journal, issn)
        db.commit()
    return {"ok": True, "journal": journal, "issn": issn, "result": payload}

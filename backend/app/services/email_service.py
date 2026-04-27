import smtplib
from email.message import EmailMessage

from app.core.config import settings


SMTP_PROVIDERS = {
    "qq.com": ("smtp.qq.com", 465),
    "163.com": ("smtp.163.com", 465),
    "126.com": ("smtp.126.com", 465),
    "gmail.com": ("smtp.gmail.com", 465),
    "outlook.com": ("smtp.office365.com", 587),
    "hotmail.com": ("smtp.office365.com", 587),
}


def detect_smtp(email: str) -> tuple[str, int, bool]:
    domain = email.split("@")[-1].lower()
    host, port = SMTP_PROVIDERS.get(domain, (f"smtp.{domain}", 465))
    use_ssl = port == 465
    return host, port, use_ssl


def send_email(sender_email: str, auth_code: str, receiver_email: str, subject: str, body: str) -> dict:
    host, port, use_ssl = detect_smtp(sender_email)
    if settings.email_dry_run:
        return {"dry_run": True, "smtp_host": host, "smtp_port": port, "receiver": receiver_email}

    message = EmailMessage()
    message["From"] = sender_email
    message["To"] = receiver_email
    message["Subject"] = subject
    message.set_content(body)

    if use_ssl:
        with smtplib.SMTP_SSL(host, port, timeout=30) as smtp:
            smtp.login(sender_email, auth_code)
            smtp.send_message(message)
    else:
        with smtplib.SMTP(host, port, timeout=30) as smtp:
            smtp.starttls()
            smtp.login(sender_email, auth_code)
            smtp.send_message(message)
    return {"dry_run": False, "smtp_host": host, "smtp_port": port, "receiver": receiver_email}

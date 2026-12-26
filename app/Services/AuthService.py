"""Authentication & password/token security service using stdlib scrypt + HMAC-SHA256."""
import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy.orm import Session

from app.Models.User import User
from app.Models.UserPreference import UserPreference

SECRET_KEY = os.getenv("SECRET_KEY", "cinecluster-dev-secret-change-in-production-ml26-b18")
TOKEN_TTL_HOURS = int(os.getenv("AUTH_TOKEN_TTL_HOURS", "168"))  # 7 days


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


class AuthService:
    @staticmethod
    def hash_password(password: str) -> str:
        salt = secrets.token_bytes(16)
        dk = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32)
        return f"scrypt${_b64url_encode(salt)}${_b64url_encode(dk)}"

    @staticmethod
    def verify_password(password: str, stored_hash: str) -> bool:
        try:
            scheme, salt_b64, dk_b64 = stored_hash.split("$")
            if scheme != "scrypt":
                return False
            salt = _b64url_decode(salt_b64)
            expected = _b64url_decode(dk_b64)
            actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=len(expected))
            return hmac.compare_digest(actual, expected)
        except Exception:
            return False

    @staticmethod
    def create_access_token(user: User) -> str:
        header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
        exp = int((datetime.now(timezone.utc) + timedelta(hours=TOKEN_TTL_HOURS)).timestamp())
        payload = _b64url_encode(
            json.dumps({"sub": user.id, "role": user.role, "exp": exp}).encode("utf-8")
        )
        signing_input = f"{header}.{payload}".encode("ascii")
        sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
        return f"{header}.{payload}.{_b64url_encode(sig)}"

    @staticmethod
    def decode_access_token(token: str) -> Optional[dict]:
        try:
            parts = token.split(".")
            if len(parts) != 3:
                return None
            header_b64, payload_b64, sig_b64 = parts
            signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
            expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
            actual_sig = _b64url_decode(sig_b64)
            if not hmac.compare_digest(expected_sig, actual_sig):
                return None
            payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
            if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
                return None
            return payload
        except Exception:
            return None

    @classmethod
    def ensure_default_users(cls, db: Session) -> None:
        if db.query(User).count() > 0:
            return
        admin = User(
            name="Admin ML Studio",
            email="admin@cinecluster.local",
            password_hash=cls.hash_password("Admin123!"),
            role="admin",
            is_active=True,
        )
        demo = User(
            name="Demo Explorer",
            email="demo@cinecluster.local",
            password_hash=cls.hash_password("Demo123!"),
            role="user",
            is_active=True,
        )
        db.add_all([admin, demo])
        db.flush()
        db.add(UserPreference(user_id=admin.id, preferences_json=json.dumps({"theme": "dark", "language": "fr"})))
        db.add(UserPreference(user_id=demo.id, preferences_json=json.dumps({"theme": "dark", "language": "fr"})))
        db.commit()

    @classmethod
    def register(cls, db: Session, name: str, email: str, password: str) -> User:
        normalized = email.strip().lower()
        if db.query(User).filter(User.email == normalized).first():
            raise ValueError("An account with this email already exists.")
        if len(password) < 6:
            raise ValueError("Password must be at least 6 characters long.")
        user = User(
            name=name.strip(),
            email=normalized,
            password_hash=cls.hash_password(password),
            role="user",
            is_active=True,
        )
        db.add(user)
        db.flush()
        db.add(UserPreference(user_id=user.id, preferences_json=json.dumps({"theme": "dark", "language": "fr"})))
        db.commit()
        db.refresh(user)
        return user

    @classmethod
    def authenticate(cls, db: Session, email: str, password: str) -> Optional[User]:
        normalized = email.strip().lower()
        user = db.query(User).filter(User.email == normalized).first()
        if not user or not user.is_active:
            return None
        if not cls.verify_password(password, user.password_hash):
            return None
        return user

    @classmethod
    def create_reset_token(cls, db: Session, email: str) -> Optional[str]:
        normalized = email.strip().lower()
        user = db.query(User).filter(User.email == normalized).first()
        if not user:
            return None
        token = secrets.token_urlsafe(24)
        user.reset_token = token
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
        return token

    @classmethod
    def reset_password(cls, db: Session, token: str, new_password: str) -> bool:
        if len(new_password) < 6:
            raise ValueError("Password must be at least 6 characters long.")
        user = db.query(User).filter(User.reset_token == token).first()
        if not user or not user.reset_token_expires_at:
            return False
        exp = user.reset_token_expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        if exp < datetime.now(timezone.utc):
            return False
        user.password_hash = cls.hash_password(new_password)
        user.reset_token = None
        user.reset_token_expires_at = None
        db.commit()
        return True

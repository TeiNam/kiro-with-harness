## External API Calls

### Reusing httpx Client

```python
# src/shared/http_client.py
from contextlib import asynccontextmanager

import httpx


class ExternalAPIClient:
    """Reusable HTTP client (Connection Pooling)."""

    def __init__(self, base_url: str, timeout: float = 30.0):
        self._client = httpx.AsyncClient(
            base_url=base_url,
            timeout=timeout,
            limits=httpx.Limits(
                max_connections=100,
                max_keepalive_connections=20,
            ),
        )

    async def get(self, path: str, **kwargs) -> httpx.Response:
        response = await self._client.get(path, **kwargs)
        response.raise_for_status()
        return response

    async def post(self, path: str, **kwargs) -> httpx.Response:
        response = await self._client.post(path, **kwargs)
        response.raise_for_status()
        return response

    async def close(self) -> None:
        await self._client.aclose()
```

### Retry Pattern

```python
import uuid

import httpx
from tenacity import (
    retry,
    retry_if_exception,
    stop_after_attempt,
    wait_exponential,
)

# 앱 전역에서 공유하는 클라이언트 (lifespan 에서 생성·종료) — 호출마다 만들지 않는다
payment_client = httpx.AsyncClient(base_url="https://api.payment.com", timeout=10.0)


def _is_transient(exc: BaseException) -> bool:
    """재시도 대상: 연결 실패·타임아웃·5xx 만. 4xx 는 다시 보내도 같은 결과다."""
    if isinstance(exc, (httpx.ConnectError, httpx.TimeoutException)):
        return True
    return isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code >= 500


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=1, max=10),
    retry=retry_if_exception(_is_transient),
    reraise=True,
)
async def _post_charge(payment: PaymentRequest, idempotency_key: str) -> PaymentResult:
    response = await payment_client.post(
        "/charge",
        json=payment.model_dump(),
        headers={"Idempotency-Key": idempotency_key},  # 재시도가 이중 결제가 되지 않게
    )
    response.raise_for_status()
    return PaymentResult.model_validate(response.json())


async def call_payment_api(payment: PaymentRequest) -> PaymentResult:
    # 키는 논리 요청당 한 번 만들고 모든 재시도에 재사용한다 (재시도마다 새로 만들면 무의미)
    return await _post_charge(payment, idempotency_key=str(uuid.uuid4()))
```

---

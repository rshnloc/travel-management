"""Static demo currency conversion reference rates (no external API keys required)."""

from fastapi import HTTPException, status


# Illustrative static reference rates relative to USD for local demo calculations only.
USD_BASE_RATES: dict[str, float] = {
    "USD": 1.0,
    "EUR": 0.92,
    "GBP": 0.79,
    "JPY": 150.0,
    "CHF": 0.88,
    "CAD": 1.36,
    "AUD": 1.52,
}


def convert_currency(amount: float, from_currency: str, to_currency: str) -> dict:
    """Convert an amount between supported demo currencies."""
    src = from_currency.strip().upper()
    dst = to_currency.strip().upper()
    if src not in USD_BASE_RATES or dst not in USD_BASE_RATES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported currency. Supported: {', '.join(sorted(USD_BASE_RATES))}",
        )

    usd_value = amount / USD_BASE_RATES[src]
    converted = usd_value * USD_BASE_RATES[dst]
    direct_rate = USD_BASE_RATES[dst] / USD_BASE_RATES[src]

    return {
        "amount": round(amount, 2),
        "from_currency": src,
        "to_currency": dst,
        "rate": round(direct_rate, 4),
        "converted_amount": round(converted, 2),
        "available_currencies": sorted(USD_BASE_RATES.keys()),
    }

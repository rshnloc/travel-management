"""Pydantic schemas for travel management endpoints."""

from typing import Literal
from pydantic import BaseModel, Field


TripStatus = Literal["planning", "booked", "in_progress", "completed", "cancelled"]
ItineraryCategory = Literal["activity", "transport", "lodging", "dining", "sightseeing"]
BookingType = Literal["flight", "hotel", "rail", "car", "tour"]
BookingStatus = Literal["confirmed", "pending", "cancelled"]
ExpenseCategory = Literal["transport", "lodging", "dining", "activities", "other"]
ChecklistCategory = Literal["prep", "clothing", "gear", "general"]
NoteTag = Literal["general", "logistics", "dining", "safety", "budget"]
PolicyTier = Literal["standard", "flexible", "executive_demo"]


class TravelPolicyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    tier: PolicyTier = "standard"
    max_lodging_per_night: float = Field(default=220.0, ge=0.0)
    max_daily_dining: float = Field(default=85.0, ge=0.0)
    max_trip_budget: float = Field(default=5000.0, ge=0.0)
    require_preapproval: bool = False
    notes: str = Field(default="", max_length=600)


class TravelPolicyCreate(TravelPolicyBase):
    pass


class TravelPolicyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    tier: PolicyTier | None = None
    max_lodging_per_night: float | None = Field(default=None, ge=0.0)
    max_daily_dining: float | None = Field(default=None, ge=0.0)
    max_trip_budget: float | None = Field(default=None, ge=0.0)
    require_preapproval: bool | None = None
    notes: str | None = Field(default=None, max_length=600)


class TravelPolicy(TravelPolicyBase):
    id: int


class TripBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    destination: str = Field(..., min_length=1, max_length=120)
    country: str = Field(default="", max_length=80)
    start_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    status: TripStatus = "planning"
    budget: float = Field(default=0.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=6)
    travelers_count: int = Field(default=1, ge=1, le=50)
    policy_id: int | None = None
    notes: str = Field(default="", max_length=2000)


class TripCreate(TripBase):
    pass


class TripCloneRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    start_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")


class TripUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    destination: str | None = Field(default=None, min_length=1, max_length=120)
    country: str | None = Field(default=None, max_length=80)
    start_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    status: TripStatus | None = None
    budget: float | None = Field(default=None, ge=0.0)
    currency: str | None = Field(default=None, min_length=3, max_length=6)
    travelers_count: int | None = Field(default=None, ge=1, le=50)
    policy_id: int | None = None
    notes: str | None = Field(default=None, max_length=2000)


class TripSummary(TripBase):
    id: int
    created_at: str
    total_spent: float = 0.0
    bookings_cost: float = 0.0
    itinerary_count: int = 0
    checklist_done: int = 0
    checklist_total: int = 0
    notes_count: int = 0


class ItineraryItemBase(BaseModel):
    day_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str = Field(default="09:00", max_length=10)
    end_time: str = Field(default="", max_length=10)
    title: str = Field(..., min_length=1, max_length=140)
    category: ItineraryCategory = "activity"
    location: str = Field(default="", max_length=140)
    notes: str = Field(default="", max_length=1000)


class ItineraryItemCreate(ItineraryItemBase):
    pass


class ItineraryItemUpdate(BaseModel):
    day_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    start_time: str | None = Field(default=None, max_length=10)
    end_time: str | None = Field(default=None, max_length=10)
    title: str | None = Field(default=None, min_length=1, max_length=140)
    category: ItineraryCategory | None = None
    location: str | None = Field(default=None, max_length=140)
    notes: str | None = Field(default=None, max_length=1000)


class ItineraryItem(ItineraryItemBase):
    id: int
    trip_id: int


class BookingBase(BaseModel):
    booking_type: BookingType = "flight"
    provider: str = Field(..., min_length=1, max_length=120)
    reference_code: str = Field(default="", max_length=40)
    status: BookingStatus = "confirmed"
    start_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str = Field(default="", max_length=10)
    location: str = Field(default="", max_length=140)
    cost: float = Field(default=0.0, ge=0.0)
    notes: str = Field(default="", max_length=1000)


class BookingCreate(BookingBase):
    pass


class BookingUpdate(BaseModel):
    booking_type: BookingType | None = None
    provider: str | None = Field(default=None, min_length=1, max_length=120)
    reference_code: str | None = Field(default=None, max_length=40)
    status: BookingStatus | None = None
    start_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    end_date: str | None = Field(default=None, max_length=10)
    location: str | None = Field(default=None, max_length=140)
    cost: float | None = Field(default=None, ge=0.0)
    notes: str | None = Field(default=None, max_length=1000)


class Booking(BookingBase):
    id: int
    trip_id: int


class ExpenseBase(BaseModel):
    category: ExpenseCategory = "other"
    description: str = Field(..., min_length=1, max_length=160)
    amount: float = Field(..., ge=0.0)
    expense_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    paid_by: str = Field(default="Demo Traveler", max_length=80)


class ExpenseCreate(ExpenseBase):
    pass


class ExpenseUpdate(BaseModel):
    category: ExpenseCategory | None = None
    description: str | None = Field(default=None, min_length=1, max_length=160)
    amount: float | None = Field(default=None, ge=0.0)
    expense_date: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")
    paid_by: str | None = Field(default=None, max_length=80)


class Expense(ExpenseBase):
    id: int
    trip_id: int


class ChecklistItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    category: ChecklistCategory = "general"
    is_completed: bool = False


class ChecklistItemCreate(ChecklistItemBase):
    pass


class ChecklistItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=140)
    category: ChecklistCategory | None = None
    is_completed: bool | None = None


class ChecklistItem(ChecklistItemBase):
    id: int
    trip_id: int


class TripNoteBase(BaseModel):
    author: str = Field(default="Demo Coordinator", min_length=1, max_length=80)
    tag: NoteTag = "general"
    content: str = Field(..., min_length=1, max_length=1500)


class TripNoteCreate(TripNoteBase):
    pass


class TripNote(TripNoteBase):
    id: int
    trip_id: int
    created_at: str


class TravelerBase(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=80)
    role: str = Field(default="Demo Traveler", max_length=60)
    email: str = Field(default="", max_length=120)
    city_label: str = Field(default="", max_length=120)
    notes: str = Field(default="", max_length=500)


class TravelerCreate(TravelerBase):
    pass


class Traveler(TravelerBase):
    id: int


class DestinationGuideBase(BaseModel):
    city: str = Field(..., min_length=1, max_length=100)
    country: str = Field(..., min_length=1, max_length=80)
    region: str = Field(default="", max_length=80)
    best_season: str = Field(default="", max_length=80)
    suggested_days: int = Field(default=5, ge=1, le=60)
    estimated_daily_budget: float = Field(default=240.0, ge=0.0)
    currency: str = Field(default="USD", min_length=3, max_length=6)
    transit_tips: str = Field(default="", max_length=600)
    highlights: str = Field(default="", max_length=800)
    sample_packing: str = Field(default="", max_length=800)


class DestinationGuideCreate(DestinationGuideBase):
    pass


class DestinationGuide(DestinationGuideBase):
    id: int


class PolicyComplianceReport(BaseModel):
    trip_id: int
    policy_name: str | None = None
    compliant: bool
    warnings: list[str] = []
    lodging_per_night: float = 0.0
    daily_dining_avg: float = 0.0


class TripDetail(TripSummary):
    itinerary: list[ItineraryItem] = []
    bookings: list[Booking] = []
    expenses: list[Expense] = []
    checklist: list[ChecklistItem] = []
    trip_notes: list[TripNote] = []
    compliance: PolicyComplianceReport | None = None


class DashboardStats(BaseModel):
    total_trips: int
    active_trips: int
    completed_trips: int
    total_budget: float
    total_spent: float
    checklist_completed: int
    checklist_total: int
    category_spend: dict[str, float]
    upcoming_trips: list[TripSummary]
    upcoming_itinerary: list[dict]


class AnalyticsSummary(BaseModel):
    total_trips: int
    average_trip_days: float
    average_daily_spend: float
    booking_confirmation_rate: float
    budget_variance: float
    destination_breakdown: list[dict]
    monthly_spend: list[dict]
    policy_compliance: list[dict]


class CurrencyConversionResult(BaseModel):
    amount: float
    from_currency: str
    to_currency: str
    rate: float
    converted_amount: float
    available_currencies: list[str]

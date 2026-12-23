# Mocking Boundaries & Test Double Architecture

Mocking is a precision tool for isolating code from non-deterministic external dependencies (networks, clocks, filesystems). Over-mocking internal code couples tests to implementation details and produces brittle test suites. This reference establishes the test double taxonomy, boundary rules, and polyglot implementations across TypeScript, Python, Go, and Rust.

---

## 1. The Test Double Taxonomy

Do not conflate all test doubles as "mocks." Use the precise double for your testing goal:

| Double Type | Definition | Typical Use Case |
| :--- | :--- | :--- |
| **Dummy** | Passed around to satisfy parameter signatures, but never used or inspected. | Placeholder config object, dummy logger. |
| **Stub** | Returns canned, predefined responses to specific queries without verifying calls. | Stubbing currency exchange rates or geolocation lookups. |
| **Spy** | Wraps a real or stubbed component to record invocation counts and arguments. | Verifying an audit event or telemetry span was dispatched. |
| **Mock** | Pre-programmed with expected calls; fails the test if calls don't match expectations. | Asserting an external payment gateway was called with exact params. |
| **Fake** | Functional implementation that takes an in-memory shortcut instead of full production I/O. | In-memory repository (Map/Dictionary), ephemeral SQLite database. |

---

## 2. The Golden Rule of Architectural Boundaries

```text
[Pure Domain Logic / State Machine] ────> TEST NATIVELY (Zero Mocks)
                 │
[Internal Service Collaborators]   ────> USE FAKES OR REAL INSTANCES
                 │
[External I/O Boundary (HTTP/Clock)] ────> MOCK / STUB AT THE BOUNDARY
```

### What to Mock:
- **Third-Party Network APIs:** Stripe, Twilio, SendGrid, OAuth identity providers.
- **System Clocks:** Date/time lookups (`Date.now()`, `datetime.utcnow()`, `time.Now()`).
- **External Hardware / Filesystem:** Printers, serial ports, cloud S3 buckets.

### What NEVER to Mock:
- **Internal Domain Logic:** Pure functions, calculations, validation rules, state machines.
- **Private Helper Methods:** If you need to mock a private method, your class violates SRP. Extract the collaborator to an interface.
- **The Database (When Testing Queries):** Never mock the ORM or SQL builder; you end up testing the mock, not the SQL. Use ephemeral databases with transaction rollbacks.

---

## 3. Polyglot Mocking Implementations

### TypeScript / JavaScript (`vitest`)
```typescript
import { describe, it, expect, vi } from 'vitest';
import { PaymentProcessor } from './payment_processor';
import { StripeGateway } from './stripe_gateway';

describe('PaymentProcessor', () => {
  it('charges the card and returns transaction receipt', async () => {
    const mockGateway: StripeGateway = {
      charge: vi.fn().mockResolvedValue({ status: 'succeeded', id: 'tx_123' })
    };
    const processor = new PaymentProcessor(mockGateway);
    const receipt = await processor.processCheckout('cust_1', 5000);

    expect(mockGateway.charge).toHaveBeenCalledWith('cust_1', 5000);
    expect(receipt.transactionId).toBe('tx_123');
  });
});
```

### Python (`pytest`)
```python
import pytest
from unittest.mock import Mock
from app.services import OrderService
from app.gateways import NotificationGateway

@pytest.fixture
def mock_notifier() -> Mock:
    notifier = Mock(spec=NotificationGateway)
    notifier.send_sms.return_value = True
    return notifier

def test_order_completion_triggers_sms(mock_notifier: Mock) -> None:
    service = OrderService(notifier=mock_notifier)
    service.complete_order({"id": "ord_99", "phone": "+1234567890"})
    mock_notifier.send_sms.assert_called_once_with("+1234567890", "Order ord_99 completed")
```

### Go (`testing` + `testify/mock`)
```go
package payment_test

import (
	"testing"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

type Gateway interface { Charge(customerID string, amount int) (string, error) }
type MockGateway struct { mock.Mock }
func (m *MockGateway) Charge(customerID string, amount int) (string, error) {
	args := m.Called(customerID, amount)
	return args.String(0), args.Error(1)
}

func TestProcessPayment(t *testing.T) {
	mockGW := new(MockGateway)
	mockGW.On("Charge", "cust_123", 4500).Return("tx_abc", nil)
	service := NewPaymentService(mockGW)

	txID, err := service.Execute("cust_123", 4500)
	assert.NoError(t, err)
	assert.Equal(t, "tx_abc", txID)
	mockGW.AssertExpectations(t)
}
```

### Rust (`cargo test` + `mockall`)
```rust
#[cfg(test)]
mod tests {
    use mockall::automock;

    #[automock]
    pub trait EmailSender { fn send(&self, to: &str, body: &str) -> Result<(), String>; }
    pub struct RegistrationService<T: EmailSender> { sender: T }

    #[test]
    fn test_user_registration_sends_email() {
        let mut mock_sender = MockEmailSender::new();
        mock_sender.expect_send().times(1).returning(|_, _| Ok(()));
        let service = RegistrationService { sender: mock_sender };
        assert!(service.register_user("user@example.com").is_ok());
    }
}
```

---

## 4. UI Component & Role Boundary Testing

When testing role-based access control (RBAC), assert authorization boundaries cleanly:

```typescript
it('omits privileged mutation controls when rendered for read-only roles', () => {
  render(<ResourceCard resource={mockItem} userRole="viewer" />);

  // Public observable state is present
  expect(screen.getByText('Resource Active')).toBeInTheDocument();

  // Privileged mutations are strictly NOT rendered in the DOM
  expect(screen.queryByRole('button', { name: /reassign/i })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
});
```

---

## 5. Polyglot Table-Driven Testing

Table-driven matrices parameterize inputs and expectations across a single assertion pipeline:

### TypeScript (`vitest` / `jest`)
```typescript
it.each([
  { input: 'user@example.com', expected: true },
  { input: 'invalid-email', expected: false },
  { input: '', expected: false }
])('validates $input -> $expected', ({ input, expected }) => {
  expect(isValidEmail(input)).toBe(expected);
});
```

### Python (`pytest`)
```python
@pytest.mark.parametrize("status,expected_active", [
    ("pending", False),
    ("active", True),
    ("suspended", False),
])
def test_status_active_flag(status: str, expected_active: bool) -> None:
    assert evaluate_active_status(status) is expected_active
```

### Go (`testing`)
```go
func TestValidateTier(t *testing.T) {
	tests := []struct{ tier string; want bool }{
		{"free", true}, {"pro", true}, {"invalid", false},
	}
	for _, tc := range tests {
		t.Run(tc.tier, func(t *testing.T) {
			if got := ValidateTier(tc.tier); got != tc.want {
				t.Errorf("ValidateTier(%q) = %v; want %v", tc.tier, got, tc.want)
			}
		})
	}
}
```

### Rust (`cargo test`)
```rust
#[test]
fn test_tax_calculation() {
    let cases = [(100, 10), (200, 20), (0, 0)];
    for (amount, expected_tax) in cases {
        assert_eq!(calculate_tax(amount), expected_tax, "failed on amount {}", amount);
    }
}
```

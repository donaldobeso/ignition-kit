# API Contracts, OpenAPI 3.1 & gRPC Specifications

High-reliability distributed systems require unambiguous, machine-readable interface contracts. This guide establishes production standards for OpenAPI 3.1 specifications (aligned with JSON Schema 2020-12), the RFC 8594/9213 deprecation lifecycle, and Protocol Buffers v3 / gRPC service contracts.

---

## 1. OpenAPI 3.1.0 Contract Architecture

OpenAPI 3.1 unifies schemas directly with JSON Schema Draft 2020-12. Nullable fields use JSON Schema type arrays (`type: ["string", "null"]`) rather than OpenAPI 3.0's legacy `nullable: true`.

```yaml
openapi: 3.1.0
info:
  title: Order Processing Service
  version: 1.2.0
  description: High-throughput order management and settlement API.
servers:
  - url: https://api.example.com/v1
    description: Production Cluster

paths:
  /orders:
    post:
      summary: Create an Order
      operationId: createOrder
      parameters:
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
            format: uuid
          description: Client-generated unique token to guarantee atomic execution.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateOrderRequest'
      responses:
        '201':
          description: Order created successfully.
          headers:
            Location:
              schema:
                type: string
              description: URI of the newly created order.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '400':
          $ref: '#/components/responses/ProblemDetailsResponse'
        '409':
          description: Concurrent idempotency key collision.
          $ref: '#/components/responses/ProblemDetailsResponse'
        '422':
          description: Validation or semantic business failure.
          $ref: '#/components/responses/ProblemDetailsResponse'

components:
  schemas:
    CreateOrderRequest:
      type: object
      required:
        - customer_id
        - amount_cents
        - currency
      properties:
        customer_id:
          type: string
          format: uuid
        amount_cents:
          type: integer
          minimum: 1
        currency:
          type: string
          enum: [USD, EUR, GBP]
        notes:
          type: ["string", "null"]
          maxLength: 500

    Order:
      type: object
      required:
        - id
        - status
        - created_at
      properties:
        id:
          type: string
          format: uuid
        status:
          type: string
          enum: [pending, processing, settled, cancelled]
        created_at:
          type: string
          format: date-time

    ProblemDetails:
      type: object
      required:
        - type
        - title
        - status
      properties:
        type:
          type: string
          format: uri
        title:
          type: string
        status:
          type: integer
        detail:
          type: string
        instance:
          type: string

  responses:
    ProblemDetailsResponse:
      description: RFC 9457 Machine-readable error envelope.
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/ProblemDetails'
```

---

## 2. API Deprecation & Sunset Lifecycle (RFC 8594 & RFC 9213)

When retiring endpoints, parameters, or versions, communicate lifecycle transitions deterministically using standardized HTTP response headers:

### Header Definitions
1. **`Deprecation` (RFC 9213):** Signals that an endpoint or version is deprecated. Value can be a boolean `true` or an `@timestamp` integer denoting when deprecation took effect:
   ```http
   Deprecation: @1762819200
   ```
2. **`Sunset` (RFC 8594):** An immutable HTTP-date (`IMF-fixdate`) declaring when the endpoint will be permanently turned off:
   ```http
   Sunset: Wed, 11 Nov 2026 00:00:00 GMT
   ```
3. **`Link`:** A canonical pointer to the migration guide:
   ```http
   Link: <https://api.example.com/docs/v2-migration>; rel="deprecation"; type="text/html"
   ```

### Standard Deprecation Response Template
```http
HTTP/1.1 200 OK
Content-Type: application/json
Deprecation: @1762819200
Sunset: Wed, 11 Nov 2026 00:00:00 GMT
Link: <https://api.example.com/v2/docs/migration>; rel="deprecation"; type="text/html"

{
  "id": "ord_123",
  "status": "settled"
}
```

---

## 3. Protocol Buffers v3 & gRPC Service Contracts

When internal services require extreme throughput, compact binary serialization, and generated type-safe stubs, define interfaces in Protobuf v3 following the canonical Buf style guide:

```protobuf
syntax = "proto3";

package orders.v1;

option go_package = "github.com/example/orders/v1;ordersv1";
option java_multiple_files = true;
option java_package = "com.example.orders.v1";

// OrderService manages the lifecycle of customer orders and transactions.
service OrderService {
  // CreateOrder executes an atomic order creation mutation.
  rpc CreateOrder(CreateOrderRequest) returns (CreateOrderResponse);

  // GetOrder retrieves an order by its unique identifier.
  rpc GetOrder(GetOrderRequest) returns (GetOrderResponse);
}

enum OrderStatus {
  // Enum zero-value must be UNSPECIFIED to prevent default accidental serialization.
  ORDER_STATUS_UNSPECIFIED = 0;
  ORDER_STATUS_PENDING = 1;
  ORDER_STATUS_PROCESSING = 2;
  ORDER_STATUS_SETTLED = 3;
  ORDER_STATUS_CANCELLED = 4;
}

message CreateOrderRequest {
  string idempotency_key = 1;
  string customer_id = 2;
  int64 amount_cents = 3;
  string currency = 4;
  optional string notes = 5;
}

message CreateOrderResponse {
  Order order = 1;
}

message GetOrderRequest {
  string order_id = 1;
}

message GetOrderResponse {
  Order order = 1;
}

message Order {
  string id = 1;
  string customer_id = 2;
  int64 amount_cents = 3;
  string currency = 4;
  OrderStatus status = 5;
  int64 created_at_unix = 6;
}
```

### Invariant Rules for Protobuf & gRPC Contracts:
- **Unique Request/Response Types:** Every RPC must have a dedicated `<Method>Request` and `<Method>Response` message. Never share request/response types across RPCs.
- **Enum Zero Value:** The first enum tag (`0`) must always be named `<ENUM_NAME>_UNSPECIFIED` to guard against uninitialized protobuf defaults.
- **Field Naming & Tag Numbers:** Use `lower_snake_case` for field names. Once assigned, **never renumber or repurpose field tags**. To retire a field, mark it `reserved <tag_number>, "<field_name>";`.
- **Package Version Suffix:** Always append the major version to the package declaration (`package orders.v1;`). Breaking changes require a package bump (`orders.v2`).

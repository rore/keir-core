# Keir rules by example

An extension is a custom rule in an application. Keir's language lets it combine inputs, conditions and calls to operations the app exposes. The app supplies its business data and actions, plus any AI assistant and review screens.

These are **logic sketches, not Keir syntax**. The booking, support, expense, quoting and inventory apps are made up. Daymark is a real **task-management demo app**; its tasks belong to Daymark, not to Keir.

## 1. Choose an answer from input

A booking app supplies whether a room permits guest bookings.

```text
Before a guest booking is saved:

  allowed ← room permits guest bookings

  IF allowed:
    ALLOW continuation
  ELSE:
    DENY with "Choose a room that allows guests"
```

**Shows:** name a yes/no value and use it to choose a decision and message. No service call is needed here. ALLOW lets the app continue its own checks; the app still handles permissions, availability and saving the reservation.

## 2. Use an operation's returned value

A support app could expose its customer-plan lookup before accepting a priority request.

```text
plan ← READ the customer's plan from the app

IF plan includes priority support:
  ALLOW the priority request
ELSE:
  DENY with "Priority support is not included"
```

**Shows:** an earlier operation's result can supply a value for a later condition. This read always runs, so its successful result is available afterward. A failed required lookup blocks continuation instead of producing an ALLOW.

## 3. Call an operation only when needed

Daymark exposes task completion and its task-reading and creation services.

```text
After Daymark saves a task completion:

  task ← READ the triggering task from Daymark
  makeFollowup ← task is completed in the selected project

  CREATE a follow-up task ONLY WHEN makeFollowup
```

**Shows:** save a condition, then use it to control whether an operation runs. A false condition skips creation. This sketch does not use the creation's returned value. The original completion is already saved; failure to create the follow-up does not undo it. The [Daymark walkthrough](guided-tour.md) shows this implemented demo flow.

## 4. Use the result of a conditional lookup

An expense app could supply a yes/no fact saying whether a claim needs an approval check, plus a lookup returning one of two approval statuses: "approved" or "not approved".

```text
needsCheck ← claim needs an approval check

approval ← LOOK UP employee approval
           ONLY WHEN needsCheck

Decision:
  IF needsCheck:
    IF approval.status is "not approved":
      DENY with "Manager approval is required"
    ELSE:
      ALLOW continuation
  ELSE:
    ALLOW continuation without reading approval
```

**Shows:** use the result of a lookup that doesn't always run. The same condition, `needsCheck`, controls both the lookup and the decision, so the compiler can tell that the result is always there when it's read.

If the lookup runs but fails, the app blocks continuation. It never falls through to ALLOW.

## 5. Apply a percentage with explicit rounding

A quoting app supplies an amount and a discount rate.

```text
subtotal ← 199.95
discountRate ← 0.075 (7.5%)
amount ← subtotal × (1 − discountRate)
amount ← round to two decimal places, ties to even
Result: 184.95
```

**Shows:** exact Decimal arithmetic and a chosen rounding rule, not binary floating-point or silent rounding. Currencies, units and accounting policy belong to the app. See the [stock and quote examples](../examples/numeric/README.md).

## 6. Work out a date when a value may be missing

An inventory app reports a delivery. Some items have an expiry date and some don't.

```text
After a delivery is recorded:

  IF the item has an expiry date:
    due ← expiry date + 7 days
  ELSE:
    due ← delivery time + 7 days

  SET the item's review date to due
```

**Shows:** a value can be missing, and the extension must say what happens then. It can add a fixed amount of time to a date. The app supplies the times, because an extension can't read the clock.

## 7. Sort records into a view

A support app shows open requests. It asks the extension about one request at a time.

```text
While a list of requests is shown, for each request:

  IF it's closed:
    HIDE it
  ELSE IF it's waiting for the customer:
    SHOW it under "Waiting" with "Customer hasn't replied"
  ELSE:
    SHOW it under "To do" with "Needs an answer"
```

**Shows:** a **read-only evaluation**. It returns a result for one record and changes nothing. The app collects the results, then groups, sorts and counts them. In Daymark, this is how a **Task view** works.

## 8. Let people change values

A support app routes requests that mention certain words. The team wants to change the words without a new extension.

```text
Settings:
  words ← "refund", "invoice"

While a list of requests is shown, for each request:

  IF the title contains any of the words, as whole words, ignoring case:
    SHOW it under "Billing"
  ELSE:
    HIDE it
```

**Shows:** two things.

- **Settings** are values that people can change later. The program stays the same, but the app checks and approves the new values before they're used.
- **Text matching** can look for whole words or for any part of the text. It compares letters. It doesn't understand meaning, so "money back" doesn't match "refund".

Settings and text matching aren't in a release yet, and neither are read-only evaluations.

## 9. Combine several moments

Some requests need more than one extension: "Create a check when a camera is lent out, and don't close the loan until the check is done." The app checks, approves and turns on the whole set as one unit. See [Mini-apps](mini-apps.md).

## From a sketch to a running extension

The app's assistant can help draft the extension. Keir compiles it against the app's declared capabilities. The app supplies example inputs and simulated service responses for review, records approval and controls activation. Keir then runs the compiled version through the app's services without another AI request.

| When it runs | What it can do |
| --- | --- |
| Before something is saved | Read, then allow or block |
| After something happened | Read, then make at most one change |
| While records are shown | Work out a result for each record. It changes nothing |

The app still enforces permissions and current business facts when saving, and checks uncertain outcomes before retrying.

Next: [follow the guided tour](guided-tour.md), [run and change an extension](quickstart.md), or [look inside Keir](inside-keir.md).

# What rules can do

Here are five kinds of rules, in plain words. The apps are made up, except Daymark, which is [the demo app](guided-tour.md).

The examples show the logic, not the Keir language. To see a real rule, read [Inside Keir](inside-keir.md).

## 1. Check something before it's saved

A booking app wants to stop guest bookings in some rooms.

```text
Before a guest booking is saved:
  if the room allows guests:  allow it
  otherwise:                  block it and say "Choose a room that allows guests"
```

The rule only decides. The app still checks permissions and saves the booking.

## 2. Look something up first

A support app accepts priority requests only from some customers.

```text
Before a priority request is saved:
  look up the customer's plan
  if the plan includes priority support:  allow it
  otherwise:                              block it and say "Priority support is not included"
```

If the lookup fails, the request is blocked. The rule never guesses.

## 3. Do something afterwards

Daymark adds a follow-up when a task is finished.

```text
After a task is completed:
  read the task
  if it's tagged "ready":  create a follow-up task
```

The completed task is already saved. If creating the follow-up fails, the completion stays.

## 4. Look something up only when needed

An expense app needs a manager's approval for some claims.

```text
Before a claim is saved:
  if the claim needs approval:
    look up the approval
    if it isn't approved:  block it and say "Manager approval is required"
  otherwise:  allow it, without any lookup
```

## 5. Calculate

A quoting app applies a discount.

```text
100 with 7.5% off = 92.5
```

Keir calculates decimals exactly and rounds the way the rule says. This needs Core 0.5.0 or later. [See this example](../examples/numeric/README.md) (it needs some setup).

## What rules can't do

Limits keep rules safe and predictable:

- They use only what the app offers. There is no internet access and no other code.
- They have no loops, and they're short: up to 8 steps, with up to 4 calls to the app.
- A rule that runs before saving can only allow or block. It can't change anything.
- A rule that runs afterwards can make one change at most.

## Next

[See a rule in a real app](guided-tour.md) · [Run your first rule](quickstart.md) · [Look inside Keir](inside-keir.md)

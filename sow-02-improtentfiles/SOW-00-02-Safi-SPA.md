# SOW 00-02: Safi SPA
Dec 10, 2026 · want to upgrade to Sonnet

## What this SOW delivers

Safi SPA creates a business's website with online ordering. A Template describes a site: its
landing page and offer, how a visitor orders and pays, and the consent ask and analytics it
carries. An Instance is one live site, at its own address. The SOW is proved with a new site
for Lotus AI Works, created from a Template by conversation and running at a test
address.

```text
Item This SOW
SOW number 00-02
Issued by Lotus AI Works LLC
Size One developer, six working hours
Due Within 24 hours of the authorized start
Status Final. Issued 10 December 2026.
```

The developer delivers seven things:
1. safi-spa.openapi.yaml , written first, from the Operations table in this SOW, in the
style of instantiation.openapi.yaml .
2. The back end, with those operations.
3. The site itself: a landing page in Astro, built with bolt.diy, and an ordering app in React
and Vite, built with Dyad. Both are filled from the Template.
4. One small analytics snippet, carried on every page.
5. A Workshop conversation in assistant-ui, where a site is created.
6. Tests A01 to A24, automated and passing live.
7. The proof and the handover.

## Standard terms

This part is the same in every SOW in the series.
Every SOW in this series delivers one standalone Service that creates Instances from
Templates. A Template is a JSON file defined by a JSON Schema that we supply. An
Instance is created from one registered Template and stays tied to it; a changed Template
is a new Template. Every Template and Instance is registered through an OpenAPI
Gateway, which assigns each a GUID and never alters a stored record. A Service is used by
conversation in an assistant-ui front end, where the AI calls the Gateway's operations. The
developer builds the Service exactly to the supplied specs and tests it against their own
instance of the Gateway. Our team then tests it from our own cloud, through our own
Gateway and endpoint.

```text
Term Rule
Size One developer, one SOW, one Service that works
by itself. Six working hours.
Delivery Due within 24 hours of the authorized start.
Specifications The JSON Schema and OpenAPI files in the SOW
are the contract. JSON Schema is the source of
truth. Build exactly to them.
Open source Used exactly as published and never modified.
Every component used is listed in the repository's
preamble.
AI-first An AI coding assistant is used throughout.
AI_LOG.md records the work as it happens. No
secret is ever given to an AI tool.
Developer's testing Against the developer's own instance of the
Gateway, in the developer's own cloud.
Our testing After handover, from our own cloud, through our
own Gateway and endpoint. It is not part of the six
hours.
Acceptance and payment We pay only when we accept the Service by
actually using it. We alone decide. There is no part
payment.
Blocked If something needed is missing, or six hours is not
credible, the developer reports BLOCKED before
starting and does not deliver a partial Service.
```

## IP rights

By agreeing to a SOW, the Developer agrees that all code, documentation and other work
created under it ("the Work") is the sole and exclusive property of Lotus AI Works LLC
from the moment it is created. To the extent the Work is not a work made for hire, the
Developer hereby irrevocably assigns to Lotus AI Works LLC all rights in it worldwide,
including all copyrights, and waives any moral rights as far as the law allows. The only
exception is the open source components listed in the preamble of the repository, each
with its name, version and license. These stay under their own licenses, and no open
source component may be used unless it is listed there. All work is done in the repository
Lotus AI Works LLC provisions in its own Git account, and every source file carries the
notice "Copyright 2026 Lotus AI Works LLC. Proprietary and confidential." The Developer
confirms that the Work is original and contains no code belonging to anyone else, apart
from the listed open source components. The Developer will keep the Work confidential,
will keep no copy and make no use of it after handover, and will sign any further document
Lotus AI Works LLC reasonably needs to confirm its ownership.

## What we supply and what the developer brings

The six hours start only when everything in both lists is in the developer's hands and
working.

```text
We supply File
The Site Template schema site-template.schema.json
The first Template, for Lotus AI Works lotus-website.site-template.json
The standard Gateway interface instantiation.openapi.yaml
The shared business description and its
schema
lotus-ai-works.business.json ,
business.schema.json
The standard event shape and its table event.schema.json , events.clickhouse.sql
The Gateway's code and bring-up script From the Safi Gateway SOW
A repository in our Git account Named at the authorized start
```

The developer brings:
Their own AWS account, with S3 and CloudFront, and their own Gateway instance.
Their own Supabase, ClickHouse and Umami, and LiteLLM with a model under the
profile standard .
Their own Stripe account, in its sandbox, with test keys.
bolt.diy, Dyad and their own AI coding assistant.
Before the clock starts, the developer confirms each of these in writing, or reports
BLOCKED:
Every supplied file is received and passes validation.
Their Gateway instance is up and register_template answers.
A file put in S3 can be read through CloudFront.
A Stripe test payment can be made in the sandbox.
Six hours is credible for this SOW.

## Components


```text
Job Component Used here for
Build the landing
page
bolt.diy, Astro The landing page, built once and
filled from the Template
Build the app Dyad, React, TypeScript, Vite,
Tailwind, shadcn/ui
The ordering app, built once and
filled from the Template
Files and delivery S3, CloudFront Serving each site
Consent c15t The consent ask
Analytics Umami, ClickHouse Every visit and every step of an
order, in both
Payment Stripe, sandbox Stripe's own hosted payment page
Working data and
sign-in
Supabase Sites, orders, sign-in to the
Workshop
Service code Node 22 with TypeScript, Ajv The back end
Chat front end assistant-ui, LiteLLM The Workshop
The OpenAPI
Gateway
The developer's own instance Registering Templates and sites
Tests Vitest, Playwright, Lighthouse A01 to A24
```

bolt.diy and Dyad are the developer's building tools. A running site is filled from its
Template by the Service; no AI writes a page when a site is created.

## The Site Template

A Site Template is a JSON file that passes site-template.schema.json . All eight fields
are required, and a field the schema does not name is refused.

```text
Field Holds What the service does with it
schema_version 1.0.0 Refuses any other value.
name Up to 80 characters The site's name.
business An ID, here lotus-ai-works Finds the shared business
description. Contact details on
the site come from there.
landing Headline, subheadline, 1 to 12
sections, the button's label
Fills the landing page.
order The item, what the visitor is asked,
and the payment
Builds the order form and the
Stripe payment. mode is test in
this SOW.
consent c15t, asked before anything, the
categories
Shows the consent ask first.
analytics Umami and ClickHouse, after
consent only
Tells the snippet where to report.
performance Lowest mobile score, 95 or more Refuses to publish a landing page
that scores less.
```

The first Template is lotus-website.site-template.json . Its three sections are three
facts from lotus-ai-works.business.json , word for word. Its payment is a test payment
of 1.00 US dollar.

## Operations

Safi SPA calls the four standard Gateway operations, with the caller's own sign-in token,
and adds seven of its own.

```text
Operation Called by Does
create_site Workshop AI Builds a site from a registered Template,
publishes it and registers it as an Instance.
get_site Workshop AI Reads one site: its address, its Template and
whether it is published.
record_consent The site Records the visitor's yes or no, and nothing
about who they are.
collect The site's snippet Receives one visit or one step of an order, after
consent, and writes it to ClickHouse.
start_order The site Saves an order as started and returns the
address of Stripe's payment page.
confirm_payment Stripe Checks Stripe's signature on the message,
then marks the order paid or refused .
get_order The site, Workshop
AI
Reads one order's status.
```

## create_site

1. Read the Template from the Gateway. If it is not there: not-found . If it is not a Site
Template or fails the schema: not-a-site-template . If mode is live : notsupported .
2. Read the business description named by business from the service's configuration.
3. Fill the landing page and the ordering app from the Template, with the consent ask
and the snippet on every page.
4. Run Lighthouse on the landing page, on mobile. If the score is below
min_mobile_score : too-slow , and nothing is published.
5. Publish to S3 under a new folder and read it back through CloudFront. That address is
the site's location .
6. Register the site with register_instance , using the caller's token and IdempotencyKey.
7. Save the site in Supabase under the GUID the Gateway returned, record
site.created and return the site.

## An order

1. The visitor presses the button and fills in what asks lists.
2. start_order saves the order as started and asks Stripe for a payment page for the
Template's amount.
3. The visitor pays on Stripe's own page. No card detail reaches the site or the service.
4. Stripe calls confirm_payment . The service checks the signature with the Stripe
signing secret. If it is wrong: refused, and nothing changes.
5. The order becomes paid . The site shows the confirmation by asking get_order .

## A visit

1. On a first visit the consent ask is shown before anything else. Nothing is sent to
Umami or to collect until it is answered.
2. record_consent records the answer.
3. After a yes, the snippet reports the visit, with the country and the kind of device, to
both Umami and collect .
4. After a no, nothing more is collected. The site still works and an order can still be
placed.

## Rules the service enforces

1. A site never changes after it is created. A changed Template is a new Template and a
new site.
2. An order is paid only when Stripe says so in a message with a valid signature.
Nothing the browser sends can mark it paid.
3. No card detail is ever received, stored or logged.
4. Nothing is collected before consent, and nothing after a no except the no itself.
5. Whether consent was given is always recorded.
6. A landing page that scores below the Template's mobile score is not published.
7. Stripe is used in its sandbox only.
8. The service registers through the Gateway with the caller's own token.
9. No secret appears in a Template, a built site, an event, a log or the repository.

## Events

One row per event in the ClickHouse table events , in the shape of event.schema.json .
service is safi-spa and instance_guid is the site.

```text
Event name Outcome Written when Keys in data
site.created ok or
refused
create_site finished, or a
rule stopped it.
mobile_score , reason
when refused
consent.answered ok A visitor answered the
consent ask.
given
page.viewed ok A page was viewed, after
consent.
path , country ,
device
order.started ok An order was saved. order_guid
order.paid ok Stripe confirmed payment. order_guid ,
amount_minor ,
currency
payment.refused refused Stripe reported a failed
payment, or a message had
a bad signature.
reason
```

An event never holds a name, an email address, a telephone number or an IP address.

## Tests

Every test passes on the developer's own Gateway instance and real services before
handover. None uses a pretend Stripe, CloudFront or Gateway.

```text
# Test Passes when
A01 A valid Template registers. An invalid
one is refused.
The Lotus AI Works website Template
returns a GUID. With consent removed it
is refused.
A02 A site is created by conversation alone. In the Workshop, the person asks for a
site and gets its address and GUID.
# Test Passes when
A03 A repeat creates no duplicate. create_site twice with one
Idempotency-Key gives one site.
A04 A changed Template is a new Template. A new headline registers as a new
Template with its parent named. The first
site is unchanged.
A05 One person cannot read another's
records.
An order is read only by its own site visit
or by the site's owner.
A06 A secret is refused. A Template holding a Stripe key is refused
as secret-found .
A07 Three further tests, written by the
developer.
Each tries to break one of the nine rules,
and fails to.
A10 The site is live The site opens at its CloudFront address,
served from S3.
A11 Speed The landing page scores 95 or above in
Lighthouse on mobile.
A12 Consent first Before the ask is answered, the browser
makes no request to Umami or to
collect .
A13 A no After a no, nothing is collected for the
visit, the site works, and
consent.answered shows given false.
A14 A yes After a yes, the same visit appears in
Umami and in ClickHouse.
A15 Paid only on Stripe's word With a Stripe test card, the order is
started until Stripe's message arrives,
then paid .
A16 A forged message A message to confirm_payment with a
wrong signature is refused and the order
stays started .
A17 A declined card Stripe's declined test card leaves the
order unpaid and writes
payment.refused .
# Test Passes when
A18 The return page Opening the confirmation page without
paying does not mark the order paid.
A19 No card details The site and the service have no field, log
or row that holds a card number.
A20 Order steps counted twice over order.started and order.paid appear
in both Umami and ClickHouse.
A21 A second site A second site from the same Template has
its own address and its own orders.
A22 Sandbox only A Template with mode set to live is
refused as not-supported .
A23 Nothing personal in events No row in events holds a name, email,
telephone number or IP address.
A24 No secrets A scan of the repository, the built site and
the logs finds no key.
```

## The proof on Lotus AI Works

1. Sign in. In the Workshop, give it lotus-website.site-template.json and ask it to
register the Template and create the site.
2. Open the site's address on a telephone. The consent ask comes first. Answer yes.
3. Read the offer. The three sections match the business description.
4. Press Start your service, fill in the four answers and pay with a Stripe test card.
5. The confirmation appears only after Stripe has confirmed. The order shows as paid in
the Workshop.
6. Show the same visit and the same order in Umami and in ClickHouse.
7. Run Lighthouse on the landing page on mobile. It scores 95 or above.
8. Open the site in a private window and answer no. Show that nothing but the answer
was recorded.
Moving the site to lotusaiworks.com in public comes later and is not part of this SOW.

## The six hours and handover

The six hours are the developer's alone and end at handover. The split below is a guide, not
a rule.

```text
Elapsed Work Tests it brings in
0:00 to
0:45
Review with the AI assistant. Write safispa.openapi.yaml . Bring up the services.
Register the Template.
A01
0:45 to 2:15 The landing page and ordering app, and
create_site to S3 and CloudFront.
A02 to A04, A10, A11,
A21
2:15 to 3:30 Orders and Stripe. A15 to A19, A22
3:30 to 4:30 Consent, the snippet, Umami and ClickHouse. A12 to A14, A20, A23
4:30 to 5:15 Secrets, privacy and three tests that try to break a
rule.
A05 to A07, A24
5:15 to 6:00 Run everything live, run the proof, freeze the Git
version and hand over.
All
```

The handover contains:
The running Service and the Lotus AI Works test site, each at a stated address.
The repository at the frozen version, with its lockfile and no secrets.
The saved output of every test, run live, and a recording of the proof.
Sign-in details for our tester.
A one-page guide to using the Service.
AI_LOG.md , and a list of anything unfinished or known to be wrong.
The developer's work is done when everything in the handover is delivered and every test
passes live. Acceptance and payment follow our own testing.

## Out of scope

Publishing at lotusaiworks.com, or any custom domain name.
Live payments, refunds, invoices and tax.
A basket, more than one item, or accounts for visitors.
Changing a site after it is created.
Any change to the Gateway or to any open source component.

## Attached files


```text
File What it is Checked on 10 December
2026
site-template.schema.json The Site Template
schema, version 1.0.0
Valid JSON Schema, Draft
2020-12. Three bad
Templates are refused.
lotus-website.site-template.json The first Template Passes the schema. Its
sections match the
business facts word for
word.
instantiation.openapi.yaml The standard
Gateway interface
Valid OpenAPI 3.1
business.schema.json , lotus-aiworks.business.json
The shared business
description
Valid, and the file passes
event.schema.json ,
events.clickhouse.sql
The standard event
shape and table
Valid, and the table was
created in ClickHouse
```

None of the files has been run against a real Gateway, Stripe or CloudFront.

## Open points


```text
# Point This SOW assumes
1 What the visitor pays for, and how much A test payment of 1.00 US dollar. The real
amount is not decided.
2 The Service's own OpenAPI file The developer writes it first, from the
Operations table. We have not supplied
one.
3 After a visitor says no Nothing more is collected, and the site
still works.
# Point This SOW assumes
4 Country and device Country from CloudFront's viewer
header, device from the browser, both
only after consent.
5 Stripe and Umami during the developer's
testing
The developer's own accounts
6 The delivery window and our testing
after handover
24 hours. No time limit and no fix round
are stated for our testing.
14 / 14
```

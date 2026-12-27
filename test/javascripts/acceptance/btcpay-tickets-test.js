import { click, visit } from "@ember/test-helpers";
import { test } from "qunit";
import { acceptance } from "discourse/tests/helpers/qunit-helpers";

const PLANS = {
  plans: [
    {
      plan_id: "plan-1",
      label: "Premium",
      group_name: "premium",
      price: "10",
      currency: "USD",
      interval: "Monthly",
      description_html: "<p><strong>Everything</strong> in the forum</p>",
    },
    {
      plan_id: "plan-2",
      label: "VIP",
      group_name: "vip",
      price: "25",
      currency: "USD",
      interval: "Lifetime",
    },
  ],
};

function noSubscription(helper) {
  return helper.response({
    subscription: null,
    payments: [],
    payment_progress: null,
    portal_url: null,
  });
}

acceptance("BTCPay | Tickets page", function (needs) {
  needs.user();
  needs.settings({ btcpay_enabled: true });

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () => helper.response(PLANS));
    server.get("/btcpay/subscription", () => noSubscription(helper));
  });

  test("lists every plan the offering returned", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-plan").exists({ count: 2 });
    assert.dom(".btcpay-plans").exists("plans are grouped in a fieldset");
    assert
      .dom(".btcpay-plan:first-of-type .btcpay-plan__amount")
      .hasText("10 USD");
  });

  test("names the interval with a rough per-day price", async function (assert) {
    await visit("/tickets");

    assert
      .dom(".btcpay-plan:first-of-type .btcpay-plan__cadence")
      .hasText("monthly (<1 per day)");
    assert
      .dom(".btcpay-plan:last-of-type .btcpay-plan__cadence")
      .hasText("lifetime", "lifetime has no per-day price");
  });

  test("gives each plan name a heading role", async function (assert) {
    await visit("/tickets");

    assert
      .dom(".btcpay-plan:first-of-type [role='heading']")
      .hasText("Premium");
  });

  test("shows the checkout button", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-checkout-btn").exists();
  });

  test("renders markdown in a plan description", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-plan__description strong").hasText("Everything");
  });

  test("says nothing about a subscription the user does not have", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-user-billing").doesNotExist();
  });
});

acceptance("BTCPay | Tickets page with a subscription", function (needs) {
  needs.user();
  needs.settings({ btcpay_enabled: true });

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () => helper.response(PLANS));
    server.get("/btcpay/subscription", () =>
      helper.response({
        subscription: {
          plan_id: "plan-2",
          plan_name: "VIP",
          status: "active",
          phase: "Normal",
        },
        payments: [],
        payment_progress: null,
        portal_url: null,
      })
    );
  });

  test("marks the current plan and blocks the cheaper one", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-plan.is-current").exists({ count: 1 });
    assert
      .dom(".btcpay-plan.is-blocked .btcpay-plan__note")
      .exists("a downgrade is shown but not selectable");
    assert.dom(".btcpay-plan.is-blocked .btcpay-plan__radio").isDisabled();
  });
});

acceptance("BTCPay | Tickets page when disabled", function (needs) {
  needs.user();
  needs.settings({ btcpay_enabled: false });

  test("renders nothing to buy", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-checkout-section").doesNotExist();
  });
});

acceptance("BTCPay | Tickets page with card payments", function (needs) {
  needs.user();
  needs.settings({
    btcpay_enabled: true,
    btcpay_card_payments: true,
    btcpay_card_button_label: "abonar con tarjeta",
  });

  let checkoutBody;

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () => helper.response(PLANS));
    server.get("/btcpay/subscription", () => noSubscription(helper));
    server.post("/btcpay/checkout", (request) => {
      checkoutBody = new URLSearchParams(request.requestBody);
      return helper.response({ error: "stop here" }, 422);
    });
  });

  test("offers a card button that asks for a card checkout", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-card-btn").hasText("abonar con tarjeta");

    await click(".btcpay-plan:first-of-type .btcpay-plan__radio");
    await click(".btcpay-card-btn");

    assert.strictEqual(checkoutBody.get("plan_id"), "plan-1");
    assert.strictEqual(checkoutBody.get("payment_method"), "card");
  });
});

acceptance("BTCPay | Tickets page without card payments", function (needs) {
  needs.user();
  needs.settings({ btcpay_enabled: true });

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () => helper.response(PLANS));
    server.get("/btcpay/subscription", () => noSubscription(helper));
  });

  test("hides the card button", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-card-btn").doesNotExist();
  });
});

acceptance("BTCPay | Tickets page with three plans", function (needs) {
  needs.user();
  needs.settings({ btcpay_enabled: true });

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () =>
      helper.response({
        plans: [
          ...PLANS.plans,
          {
            plan_id: "plan-3",
            label: "Pro",
            group_name: "pro",
            price: "50",
            currency: "USD",
            interval: "Yearly",
          },
        ],
      })
    );
    server.get("/btcpay/subscription", () => noSubscription(helper));
  });

  test("features the middle plan", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-plan.is-featured").exists({ count: 1 });
    assert
      .dom(".btcpay-plan:nth-of-type(2).is-featured .btcpay-plan__ribbon")
      .hasText("Most popular");
  });
});

acceptance("BTCPay | Tickets page when logged out", function (needs) {
  needs.settings({
    btcpay_enabled: true,
    allow_new_registrations: true,
    invite_only: false,
    btcpay_landing_title: "Curso abierto",
    btcpay_landing_points: "Leer: capítulo 1: completo|Practicar",
    btcpay_landing_quotes:
      "Un antes y un después — nauta — /images/avatar.png|Sin avatar — otro",
    btcpay_landing_link: "https://example.com/curso",
  });

  needs.pretender((server, helper) => {
    server.get("/btcpay/plans", () => helper.response(PLANS));
  });

  test("wraps the plans in a landing built from the settings", async function (assert) {
    await visit("/tickets");

    assert.dom(".btcpay-page-title").hasText("Curso abierto");
    assert.dom(".btcpay-landing__point").exists({ count: 2 });
    assert
      .dom(".btcpay-landing__point:first-of-type p")
      .hasText("capítulo 1: completo", "only the first colon splits");
    assert
      .dom(".btcpay-landing__quotes blockquote")
      .hasText("Un antes y un después");
    assert.dom(".btcpay-landing__quotes cite").hasText("nauta");
    assert
      .dom(".btcpay-landing__quote img")
      .exists({ count: 1 }, "the avatar is optional")
      .hasAttribute("src", "/images/avatar.png");
    assert
      .dom(".btcpay-landing__link")
      .hasAttribute("href", "https://example.com/curso");
    assert.dom(".btcpay-landing__signup").exists();
    assert.dom(".btcpay-plan").exists({ count: 2 });
  });
});

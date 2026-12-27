import Component from "@glimmer/component";
import { service } from "@ember/service";
import getURL from "discourse/lib/get-url";
import { i18n } from "discourse-i18n";
import { btcpayText } from "../lib/btcpay-text";
import BtcpayPageHeader from "./btcpay-page-header";

// List settings, and the translations behind them, join their items with "|"
function splitItems(list) {
  return (list || "").split("|").filter((item) => item.trim());
}

// Members get the plain header; a logged-out visitor gets a short landing
// around the same plans.
export default class BtcpayTicketsLayout extends Component {
  @service siteSettings;
  @service currentUser;

  get points() {
    return splitItems(
      btcpayText(
        this.siteSettings,
        "btcpay_landing_points",
        "btcpay.landing.points"
      )
    ).map((item) => {
      const [title, ...rest] = item.split(":");
      return { title: title.trim(), text: rest.join(":").trim() };
    });
  }

  get quotes() {
    return splitItems(this.siteSettings.btcpay_landing_quotes).map((item) => {
      const [text, name, avatar] = item.split(" — ").map((part) => part.trim());
      return { text, name, avatar };
    });
  }

  get canSignUp() {
    return (
      this.siteSettings.allow_new_registrations &&
      !this.siteSettings.invite_only
    );
  }

  get signupUrl() {
    return getURL("/signup");
  }

  <template>
    {{#if this.currentUser}}
      <BtcpayPageHeader @page="tickets" />
      {{yield}}
    {{else}}
      <div class="btcpay-landing">
        <header class="btcpay-landing__hero">
          <BtcpayPageHeader @page="landing" />

          <div class="btcpay-landing__actions">
            {{#if this.canSignUp}}
              <a
                href={{this.signupUrl}}
                class="btn btn-primary btcpay-landing__signup"
              >
                {{i18n "btcpay.landing.signup"}}
              </a>
            {{/if}}
            {{#if this.siteSettings.btcpay_landing_link}}
              <a
                href={{this.siteSettings.btcpay_landing_link}}
                class="btn btn-default btcpay-landing__link"
              >
                {{i18n "btcpay.landing.link_label"}}
              </a>
            {{/if}}
          </div>
        </header>

        {{#if this.points.length}}
          <ul class="btcpay-landing__points">
            {{#each this.points as |point|}}
              <li class="btcpay-landing__point">
                <h2>{{point.title}}</h2>
                {{#if point.text}}
                  <p>{{point.text}}</p>
                {{/if}}
              </li>
            {{/each}}
          </ul>
        {{/if}}

        {{yield}}

        {{#if this.quotes.length}}
          <section class="btcpay-landing__quotes">
            <h2>{{i18n "btcpay.landing.quotes_title"}}</h2>
            <ul>
              {{#each this.quotes as |quote|}}
                <li class="btcpay-landing__quote">
                  {{#if quote.avatar}}
                    <img
                      src={{quote.avatar}}
                      alt=""
                      width="40"
                      height="40"
                      loading="lazy"
                      referrerpolicy="no-referrer"
                    />
                  {{/if}}
                  <div>
                    <blockquote>{{quote.text}}</blockquote>
                    {{#if quote.name}}
                      <cite>{{quote.name}}</cite>
                    {{/if}}
                  </div>
                </li>
              {{/each}}
            </ul>
          </section>
        {{/if}}
      </div>
    {{/if}}
  </template>
}

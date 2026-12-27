import BtcpayCheckout from "../components/btcpay-checkout";
import BtcpaySubscriptionStatus from "../components/btcpay-subscription-status";
import BtcpayTicketsLayout from "../components/btcpay-tickets-layout";

export default <template>
  <div class="btcpay-page btcpay-tickets-page">
    <BtcpayTicketsLayout>
      <BtcpayCheckout />
      <BtcpaySubscriptionStatus @hideWhenEmpty={{true}} />
    </BtcpayTicketsLayout>
  </div>
</template>

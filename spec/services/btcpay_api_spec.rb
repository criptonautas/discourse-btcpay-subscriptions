# frozen_string_literal: true

require "rails_helper"

describe DiscourseBtcpay::BtcpayApi do
  before do
    SiteSetting.btcpay_server_url = "https://btcpay.example.com"
    SiteSetting.btcpay_api_key = "key"
  end

  it "talks to a BTCPay on a public address" do
    stub_request(:get, "https://btcpay.example.com/api/v1/server/info").to_return(
      status: 200,
      body: { version: "2.3.0" }.to_json,
    )

    expect(described_class.new.server_info["version"]).to eq("2.3.0")
  end

  it "refuses a BTCPay that resolves to a private address" do
    allow(FinalDestination::SSRFDetector).to receive(:lookup_ips).and_return(["10.0.0.5"])

    expect { described_class.new.server_info }.to raise_error(
      described_class::ApiError,
      /not reachable/,
    )
  end
end

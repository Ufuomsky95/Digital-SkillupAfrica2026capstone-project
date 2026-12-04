
export async function charge({ decline = false } = {}) {
  // This mock gateway deliberately does not receive card details.
  if (decline) {
    return { approved: false, reason: 'PAYMENT_DECLINED' };
  }

  return {
    approved: true,
    transactionId: `MOCK-${Date.now()}`,
  };
}

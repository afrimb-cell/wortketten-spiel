// Kein E-Mail-Versand in der Demo
export default { createTransport: () => ({ sendMail: async () => ({ messageId: 'demo' }) }) };

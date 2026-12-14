// Os marcadores entre sublinhados duplos são preenchidos no deploy (.github/workflows/deploy.yml)
// a partir das variáveis do environment "production" no GitHub. Não coloque valores reais aqui.
export const environment = {
  production: true,
  apiUrl: '__API_URL__',
  // Supabase Auth: URL do projeto e chave pública (publishable/anon).
  supabaseUrl: '__SUPABASE_URL__',
  supabasePublishableKey: '__SUPABASE_PUBLISHABLE_KEY__',
  APP_REMEMBERED_EMAIL_KEY: 'rememberedEmail',
  APP_USER_KEY: 'user',
  WHATSAPP_SUPPORT_NUMBER: '__WHATSAPP_SUPPORT_NUMBER__',
};

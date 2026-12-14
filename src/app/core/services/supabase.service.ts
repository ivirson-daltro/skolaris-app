import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/**
 * Cliente do Supabase usado só para autenticação (login, sessão, senha).
 * Os dados continuam vindo da API. Com o RLS ligado e sem políticas, a chave
 * pública não lê nenhuma tabela.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabasePublishableKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Lê a sessão do link de redefinição de senha enviado por email.
        detectSessionInUrl: true,
      },
    },
  );
}

-- Cover the auth.users foreign key for token cleanup/revocation and user deletion.
create index if not exists pac_booking_push_tokens_auth_user_id_idx
  on public.pac_booking_push_tokens(auth_user_id);

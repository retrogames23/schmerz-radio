-- Gruppenräume: Der Passwort-Hash ist für Spieler nicht mehr lesbar.
-- Frühere Migrationen entzogen nur das Spaltenrecht. Das wirkt nicht, solange
-- das Leserecht auf der ganzen Tabelle besteht. Deshalb: Tabellenrechte weg,
-- danach nur die Spalten freigeben, die das Spiel braucht. Geschrieben wird
-- ausschließlich vom Server (service_role), dessen Rechte bleiben unverändert.
REVOKE ALL ON public.dsa_group_rooms FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, host_user_id, name, setting, wish_brief, include_npc_companions,
  max_players, status, session_id, current_image_tag, summary, turn_idx,
  collect_started_at, ap_awarded, created_at, updated_at, has_password
) ON public.dsa_group_rooms TO authenticated;

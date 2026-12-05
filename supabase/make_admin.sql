-- Torna uma conta existente gestora da prefeitura.
-- 1) A pessoa cria a conta normalmente pelo app (#/app/cadastro) e confirma o e-mail.
-- 2) Rode este comando no SQL Editor do Supabase, trocando o e-mail:
update public.profiles
   set role = 'admin'
 where id = (select id from auth.users where email = lower('gestao@suaprefeitura.gov.br'));

-- Para retirar o acesso:
-- update public.profiles set role = 'citizen' where id = (select id from auth.users where email = lower('...'));

-- Para ver quem é gestor:
-- select u.email, p.name from public.profiles p join auth.users u on u.id = p.id where p.role = 'admin';

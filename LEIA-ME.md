# Fotonça: diagnóstico da Etapa 0

## Endereço definitivo
https://SEU-USUARIO.github.io/fotonca/
Troque SEU-USUARIO pelo seu nome no GitHub (em minúsculas). Depois de confirmado na página, não mude o usuário, o nome do repositório nem o domínio.

## Publicar pelo celular (Chrome)
Somente depois da sua aprovação. A página precisa de HTTPS: abrir o index.html direto do celular não funciona.
1. Em github.com, crie a conta. Em Settings > Emails, ative "Keep my email addresses private".
2. Toque em + > New repository. Nome: fotonca. Visibilidade: Public. Marque "Add a README". Create.
3. Se os botões não aparecerem, no menu do Chrome ative "Para computador".
4. No repositório: Add file > Upload files > choose your files. Selecione só: index.html, app.js, sw.js, manifest.webmanifest, icon-192.png, icon-512.png, mediabunny.min.mjs, LICENSE-mediabunny.txt, LEIA-ME.md. Se o arquivo veio em .zip, extraia antes no app Meus Arquivos. Commit changes.
5. Settings > Pages > Source: Deploy from a branch > main, /(root) > Save.
6. Espere alguns minutos e abra o endereço. Confira o cadeado (HTTPS), confirme o endereço e instale pelo menu do Chrome.

## Nunca envie ao repositório
Fotos, vídeos, áudios, relatórios exportados, capturas com dados pessoais, senhas, tokens, chaves ou o catálogo de câmeras. O repositório é público e o histórico guarda o que já foi enviado. A página não envia seus dados; não há busca em servidores externos.

## Proteção dos arquivos
Limpar dados do site apaga fotos, vídeos e resultados. Depois de cada sessão, salve cópias dos arquivos que quer manter e exporte o relatório.

## Atualizar a página
Envie os arquivos novos por cima e aumente a versão em sw.js (a atual é fotonca-diag-v5; a próxima, v6). Sem isso, o celular continua com a cópia antiga. Depois abra a página com internet e toque em "Atualizar agora". Não limpe os dados do site.

## Biblioteca do T16
Mediabunny 1.50.8, Copyright Vanilagy e colaboradores, licença MPL-2.0 (LICENSE-mediabunny.txt). O arquivo mediabunny.min.mjs é o original do pacote npm, sem modificações. Código-fonte: https://github.com/Vanilagy/mediabunny (tag v1.50.8). Envie os dois arquivos ao repositório junto com os demais. Não edite o .mjs: a página confere o SHA-256.

O T16 continua PENDENTE até uma conversão H.264 + AAC ser concluída no aparelho.

## Limites
Temperatura é anotada por você. Memória mostra só a parte usada pelo JavaScript. Os estados só mudam quando você marca.

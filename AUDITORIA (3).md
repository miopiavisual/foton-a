# Auditoria da Etapa 0 (diag-5), 30/12/2026

Não precisa ser enviada ao repositório. Nada foi publicado, nada foi executado no Galaxy A15 5G e a Etapa 1 não começou.

## T16: PENDING
A conversão exigida (H.264 + AAC em MP4) não pôde ser executada: o Chromium deste ambiente decodifica AAC, mas não o codifica. Falta um navegador que codifique AAC, a ser verificado no Galaxy A15 5G. A página mostra "(PENDENTE)" no T16 até validar uma saída real no aparelho, e o relatório exportado traz conversaoT16: PENDING.

## Pacote e integridade
- Arquivo: mediabunny-1_50_8__1_.tgz, enviado por você.
- SHA-512 calculado aqui igual ao informado: sha512-LgykLyQzhdpo0V2yw3UXmOpj+b4JAGdpHBwsPE6kjSt8Za0d1VllD+FV7EGHBcdV4+oHUAo+yrqbVAWxNSDCPQ==
- SHA-256 do .tgz, igual ao informado: dcc77505022b9ca0378acc7d0cdf62bd1b168f4479ce31e2e23151caea69a8ec
- Esse SHA-256 é do pacote, não do bundle. A página confere o bundle com o hash dele: f96698b66a10b5846c57e8c35bc34024b791259d35fa22b172ee1ea2a19296cd
- package.json: mediabunny 1.50.8, MPL-2.0.
- Bundle e licença copiados byte a byte: confirmado.
- A comparação do SHA-512 foi com o valor que você enviou; não consultei o registro npm.
- O bundle não tem import externo, eval nem new Function. Tem new Worker (coberto por worker-src 'self' blob:).

## Licença
MPL-2.0, texto em LICENSE-mediabunny.txt, cabeçalho do bundle preservado, sem modificações. Origem do código-fonte indicada no LEIA-ME.md (github.com/Vanilagy/mediabunny).

## Arquivos
- Novos: LICENSE-mediabunny.txt, mediabunny.min.mjs
- Modificados: LEIA-ME.md, app.js, sw.js, AUDITORIA.md
- Inalterados: icon-192.png, icon-512.png, index.html, manifest.webmanifest

## Verificações estáticas
- 18 testes (T01 a T18). Sintaxe de app.js e sw.js: OK.
- tsc --checkJs (só app.js, não a biblioteca): 370 apontamentos, em sua maioria de tipagem. Nomes não reconhecidos: PressureObserver, showSaveFilePicker (APIs do navegador protegidas no código).
- CSP: script-src e connect-src restritos a 'self'. Sem CDN.

## Integração com a biblioteca real (Chromium de computador, sem mocks)
Entradas geradas com ffmpeg (padrão de teste e tom, 1920x1080, 12 s). Saídas conferidas com ffprobe, decodificação completa pelo ffmpeg (0 erros) e reprodução no navegador por 2 s.

| Teste | Entrada | Saída |
|---|---|---|
| Biblioteca direta | MP4 H.264 + AAC | MP4 H.264 + Opus, 10,000 s, 300 quadros |
| Biblioteca direta | WebM VP9 + Opus | MP4 H.264 + Opus, 10,02 s, 300 quadros |
| Variante do app | MP4 H.264 + AAC | MP4 H.264 + Opus, 10 s, 30 qps, áudio decodificado, validação aceita |

- No primeiro caso, o áudio não foi copiado: a biblioteca o recodificou para Opus.
- A variante é uma cópia temporária do app com o áudio Opus no lugar de AAC (três trocas de codec). Comprova o fluxo de conversão e validação, não o T16.
- App sem alterações com a entrada AAC: parou em "codec não suportado", original intacto, T16 PENDING.
- Offline: a biblioteca local carregou. As conversões acima rodaram na mesma página, sem requisições externas nem violações de CSP.
- Bundle adulterado: recusado por SHA-256.
- Atualização diag-4 para diag-5: registro, arquivo de prova e hashes preservados.
- Os outros 17 testes não foram repetidos nesta rodada; o código deles não mudou desde a diag-4.

## Limitações
- AAC, desempenho, calor e memória na conversão só se medem no aparelho.
- As entradas são sintéticas. Vídeos da câmera (rotação, HDR, taxa variável) não foram testados.
- Valem as limitações anteriores: temperatura anotada à mão, sem gravação garantida em segundo plano, limpar dados do site apaga os arquivos.
- O envio ao GitHub Pages e o tipo de conteúdo do .mjs servido por ele não foram testados.

## Próximos passos
1. Você revisar esta auditoria e decidir sobre a publicação da Etapa 0.
2. Depois de publicar, rodar T01 a T18 no A15 5G (todos dependem dele) e enviar o relatório.
3. T16: usar um vídeo da câmera em 1080p com áudio. Se o AAC não for suportado, decidir entre WebM/Opus, codificador AAC adicional ou módulo nativo, sem retirar a exportação MP4 do plano.

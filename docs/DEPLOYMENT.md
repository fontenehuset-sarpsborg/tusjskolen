# Publisering og feilsøking

Tusjskolen publiseres fra `.github/workflows/deploy.yml` når en komplett endring er sendt til `main`.

- Kjør `npm run build` lokalt for å typekontrollere og bygge.
- `scripts/verify-dist.mjs` verifiserer at HTML bruker /tusjskolen/-prefikset og at refererte JS/CSS-filer finnes i `dist`.
- Det er bare én workflow per push på `main`. `ci.yml` kjører utelukkende for pull requests.
- Vite produserer stabile bundle-navn for å unngå at mellomlagret HTML viser til slettede hash-filer ved hyppige deploy.
- GitHub Pages sitt publiseringsoppsett skal bruke **GitHub Actions**, ikke «Deploy from a branch».

## Dersom brukeren ser blank side

1. Sjekk at «Publish Tusjskolen» er grønn, inkludert steg «Verify deploy asset paths».
2. Test nytt privat/inkognito-vindu eller hard oppdatering.
3. Se DevTools > Network etter JS/CSS med status 404, og DevTools > Console for unhandled errors.
4. Noter forespurt JS-URL, status og konsollfeil. Ikke anta at vellykket bygging betyr at nettleserinnlasting fungerer.

For å redusere antall GitHub-varsler, oppdater flere relaterte filer i **ett commit** per logisk endring. Varslingspreferanser er ellers kontostyrte under GitHub Settings > Notifications.

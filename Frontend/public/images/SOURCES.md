# Logo da RedeCamarão

- `logo-redecamarao.png` contém o símbolo da última referência de marca com fundo transparente e é usado no favicon.
- `logo-redecamarao-integrada.svg` combina o símbolo à esquerda com o letreiro vetorial “REDE CAMARÃO” à direita. O degradê horizontal vai de `#FF3131` a `#FF914D`. O cabeçalho e o rodapé carregam o SVG em uma única requisição.
- `logo-redecamarao-integrada.png` contém a mesma composição transparente em alta resolução para o publicador de marca do Cloudinary.
- Republicação: `node Backend/scripts/publish-brand.cjs`. O script usa o hash da composição integrada, mantém sua proporção e transparência, verifica a URL e atualiza `src/data/brand.ts`.
- As fotografias desta pasta são referências locais sem uso nas telas atuais.

# Fotografias ilustrativas do marketplace

As imagens representam a apresentação visual; não são fotos dos produtores ou anúncios de exemplo.

- `shrimp-farm.jpg`: [RAS Aquaculture — Coastal shrimp aquaculture ponds](https://www.ras-aquaculture.com/post/can-small-scale-shrimp-farming-be-sustainable-new-research-points-the-way-forward).
- `shrimp-gray.jpg`: [CBS News — Market display of fresh shrimp](https://www.cbsnews.com/news/shrimp-sold-at-walmart-costco-tied-to-slave-labor/).
- `shrimp-white.jpg`: [Key Largo Fisheries — Seafood market display](https://www.keylargofisheries.com/blogs/sustainability/how-to-tell-if-your-seafood-is-fresh-a-buyer-s-guide).
- `shrimp-fresh.jpg`: [The Island Packet — Shrimp on ice](https://www.islandpacket.com/news/local/community/beaufort-news/article314758986.html).
- `shrimp-premium.jpg`: [Tripadvisor — Mae Klong Railway Market](https://www.tripadvisor.co.uk/Attraction_Review-g12966454-d2049176-Reviews-Mae_Klong_Railway_Market_Hoop_Rom_Market-Mae_Klong_Samut_Songkhram_Province.html).

Os direitos das fotos pertencem aos respectivos autores. Substituir por fotografias próprias ou licenciadas antes de publicar comercialmente.

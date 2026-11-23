# Store listing (draft for Google Play / other stores)

See `store/PLAY.md` for the full Google Play checklist, form answers and assets (`store/play/`).

Drafts for the publisher to review. Nothing here is a medical, legal or safety guarantee. The app is not a replacement for emergency services.

## English

**Title (30):** Survival Guide Offline
**Short description (80):** Survival guides, tools and nearby messages. Works with no internet.
**Full description:**
Survival Guide Offline keeps step-by-step help on your phone for when there is no signal.

- 590+ guides and 130+ scenarios: first aid, water, shelter, fire, food, navigation, weather, signals, family and the wilderness, with step-by-step instructions, illustrations and tips. General information, not a substitute for professional care or emergency services.
- "I need help now": a short path to the first emergency step, plus emergency numbers by country.
- Toolbox: flashlight, SOS light and whistle, compass, level, sound meter, metal detector, calculator and converters, notes with drawing, agenda, recorder, QR reader.
- Family circles: share your position with people you trust with no internet and no server. Positions are encrypted and travel phone to phone (Bluetooth, direct link or QR).
- Nearby messages and optional location channels (off until you agree).
- Optional AI assistant that runs on your phone after you download a model. Emergency steps never depend on it.
- 40+ offline games and pastimes: chess, checkers, sudoku, solitaire, dominoes and more, against the phone (easy, medium, hard), on the same phone or with a friend on another phone.
- Free. No ads, no analytics, no account. Your data stays on your device.

**Keywords:** survival, offline, first aid, emergency, wilderness, hiking, camping, compass, SOS, preparedness
**Category:** Tools (or Health & Fitness)
**Content rating notes:** contains first-aid and emergency information; no violence, no user-generated public feed except optional nearby/location messages (public, unmoderated; see below).

### Data safety answers (draft)
- Data collected by the developer: **none**. No analytics, no ads, no crash reporting, no account.
- Data processed on the device only: favourites, notes, checklists, family plan, location (when you use a feature), messages, recordings, AI chats.
- Data shared: only what the user chooses to send. Nearby messages and circle positions go to other phones (encrypted for private channels and circles). Location channels (opt-in) send a coarse area code as public messages to third-party Nostr relays; optional Tor routing hides the IP address.
- Encryption in transit: circle and private-channel content is end-to-end encrypted with a shared key. Backups are encrypted with a user password.
- Deletion: all data can be removed from Settings or by uninstalling.

### Permissions and why
- Location: coordinates, sun times, return trail, SOS position, family circles, optional location channels.
- Camera: flashlight and QR scanning. Microphone: recorder and sound meter only when pressed.
- Bluetooth (nearby devices) and foreground service: optional nearby mesh and position sharing in the background (one ongoing notification).
- SMS: only in the version installed outside Google Play. The Google Play version does not request it.
- Notifications: reminders for expiring supplies and agenda events, install and alert messages.
- Internet: only for features the user turns on (model download, forecast, location channels, updates).

### Release notes (example)
New: family circles (offline location sharing), Bluetooth mesh, assistant chats and background install, new layout (Explore, Tools, More), 290+ wilderness guides and 100 scenarios.

## Português

**Título (30):** Guia de Sobrevivência Offline
**Descrição curta (80):** Guias de sobrevivência, ferramentas e mensagens próximas. Funciona sem internet.
**Descrição completa:**
O Guia de Sobrevivência Offline guarda no celular ajuda passo a passo para quando não há sinal.

- Mais de 590 guias e 130 cenários: primeiros socorros, água, abrigo, fogo, comida, orientação, clima, sinais, família e a mata, com passo a passo, ilustrações e dicas. Informação geral, não substitui atendimento profissional nem serviços de emergência.
- "Preciso de ajuda agora": caminho curto até o primeiro passo de emergência, mais números de emergência por país.
- Ferramentas: lanterna, luz SOS e apito, bússola, nível, medidor de som, detector de metais, calculadora e conversores, notas com desenho, agenda, gravador, leitor de QR.
- Círculos da família: compartilhe sua posição com quem você confia, sem internet e sem servidor. As posições são criptografadas e viajam de celular em celular (Bluetooth, link direto ou QR).
- Mensagens próximas e canais de localização opcionais (desligados até você aceitar).
- Assistente de IA opcional que roda no seu celular depois de baixar um modelo. Os passos de emergência nunca dependem dele.
- Mais de 40 jogos e passatempos offline: xadrez, damas, sudoku, paciência, dominó e mais, contra o celular (fácil, médio, difícil), no mesmo celular ou com um amigo em outro celular.
- Grátis. Sem anúncios, sem análise de uso, sem conta. Seus dados ficam no seu aparelho.

**Palavras-chave:** sobrevivência, offline, primeiros socorros, emergência, mata, trilha, camping, bússola, SOS, preparo
**Observação de classificação:** traz informações de primeiros socorros e emergência; sem violência; mensagens públicas só nos recursos opcionais de mensagens próximas e canais de localização (sem moderação central).

### Respostas de segurança de dados (rascunho)
- Dados coletados pelo desenvolvedor: **nenhum**.
- Dados tratados só no aparelho: favoritos, notas, listas, plano da família, localização (quando você usa um recurso), mensagens, gravações, conversas com a IA.
- Dados compartilhados: só o que o usuário escolher enviar. Os canais de localização (opcionais) enviam um código de área aproximado como mensagem pública a relays Nostr de terceiros; o Tor opcional esconde o IP.
- Criptografia: conteúdo de círculos e canais privados é criptografado ponta a ponta; backups com senha do usuário.
- Exclusão: nas Configurações ou desinstalando o app.

## Checklist before publishing
- [ ] Professional review of guides (first aid, poisoning, heart, stroke, diabetes, asthma, radiation, chemical first)
- [ ] Verify emergency numbers and add sources
- [ ] Native-speaker review of es/fr/ar/hi/zh; Arabic visual check on a device
- [ ] Legal review of `docs/PRIVACY.md` and `docs/TERMS.md`
- [ ] Icons, feature graphic, screenshots for the final layout (existing screenshots in `store/` are from the older layout)
- [ ] Real-device tests listed in `PENDING.md`
- [ ] Release signing key (the committed update key is for sideloading only)

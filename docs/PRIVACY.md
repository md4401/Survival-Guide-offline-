# Privacy Policy / Política de Privacidade

*Version 1.0 (draft for legal review) · Versão 1.0 (rascunho para revisão jurídica)*

## English

**Who we are.** [Publisher name, address and contact — to be completed.] This policy describes the Survival Guide app ("the app").

**1. The short version.** The app works offline. It has no account, no ads, no analytics and no server of its own. We do not collect, receive or sell personal data. What you save stays on your device.

**2. What the app stores on your device.** Favorites and reading history; notes; checklists; counters and the crisis diary; the family plan (names and phone numbers you type); your local profile (people, home type, country, language, settings); saved error reports; the location you chose for sun and Moon times; the nearby-messages identity (a key pair and the name you choose), channels you joined and the messages stored on the device; and, only if you download them, AI model files. This data is kept in the browser or app storage (IndexedDB and Cache Storage). It is removed when you clear the app's data or uninstall it. We cannot access it.

**3. When the app uses the network.** Only when you start it: (a) downloading an optional AI model from huggingface.co and loading its runtime from cdn.jsdelivr.net — these services can see your IP address and request metadata; no question, profile, message or location is sent; (b) a future content-pack update or error-report upload exists in the code but is **switched off** and has no server configured. Fonts, scripts, maps of countries and climate data are bundled and need no network.

**4. Permissions.** *Camera:* only to use the light as a flashlight and to scan QR codes (nearby messages, family plan, QR reader); no photo or video is stored or sent. *Microphone:* only when you press record in the audio recorder or measure in the sound level meter; recordings stay on your device and are never uploaded; the sound meter keeps no audio. *Location:* only when you ask for your coordinates, the sun/Moon times for your position, or to attach a position to an SOS you choose to send; it is never sent automatically. *Motion and magnetic sensors:* compass, level, step counter and metal detector, only while those screens are open. *Vibration and screen-on:* while the light or a timer is active. *Local network:* for a live link with a nearby device (see section 5). *Text messages (SMS, Android app):* only when you queue an SOS text message; it is sent through your SIM to the numbers you typed, with your position if you allowed it, and may cost money; the queue stays on your phone.

**5. Nearby messages.** Messages are signed with a key created on your device and may be encrypted with a channel passphrase you share. Messages travel only between devices that meet (by QR/text bundle or a live link on the same local network) and may be **carried and relayed by other people's devices**; any device that carries a public message can read it, and a private message can be read only by devices that know the channel passphrase. The name you choose, your short device code and the time of each message are visible to the people who receive it. A SOS with a position shares that position with everyone who receives the message. A live link exchanges local network addresses with the other device so the two can connect; no server is involved. You can delete the messages on your device at any time; we cannot delete copies held by other people's devices. Do not use the app to send information you would not want strangers nearby to read.

**5b. Family circles, Bluetooth and location channels.** A *family circle* shares your position only if you switch sharing on. The position (and a battery level) is encrypted with the circle key and travels phone to phone like nearby messages; people who hold the circle key can read it, and other phones may carry the encrypted data without reading it. Places you save for arrive/leave alerts stay on your phone. On Android, sharing and Bluetooth keep running in the background with an ongoing notification while they are on; you can turn them off or choose approximate positions at any time. *Bluetooth* (Android app) is used only to find and talk to nearby phones that run this app, and is off until you turn it on. *Location channels* are off until you agree: they share only a coarse area code (geohash), never exact GPS, as public messages through third-party Nostr relays that can see your IP address unless you turn on Tor routing (Android app), which sends the app's web traffic through the Tor network. We run no server for any of this.

**6. Backups.** Exported backups are encrypted on your device with a password you choose. We cannot recover a lost password and cannot read the file.

**7. Children.** The app does not knowingly collect data from anyone. Parents control the device and the data on it.

**8. Third-party data and services.** Country, city and climate data come from public datasets (see About → Credits). The optional AI model is provided by its publisher under its own license; running it happens on your device.

**9. Security.** Data stays on your device protected by the device's own security. The app signs messages (Ed25519) and encrypts private channels and backups (AES-GCM). No system is perfectly secure.

**10. Your rights (LGPD, GDPR and similar).** Because the publisher does not collect or receive your personal data, there is nothing to access, correct, export or delete on our side; you control all of it on your device (Settings → Backup, delete messages, clear app data). If a future version adds a server, this policy will be updated before it is enabled and you will be asked for consent. *[Lawyer: confirm roles, legal bases, international transfer and the contact for data-protection requests.]*

**11. Changes.** We will publish changes here and in the app, with the date. **12. Contact.** [privacy contact — to be completed.]

## Português

**Quem somos.** [Nome, endereço e contato do publicador — a completar.] Esta política descreve o app Guia de Sobrevivência ("o app").

**1. Resumo.** O app funciona offline. Não tem conta, anúncios, análise de uso nem servidor próprio. Não coletamos, recebemos nem vendemos dados pessoais. O que você salva fica no seu aparelho.

**2. O que o app guarda no seu aparelho.** Favoritos e histórico de leitura; notas; checklists; contadores e diário de crise; o plano familiar (nomes e telefones que você digita); seu perfil local (pessoas, moradia, país, idioma, configurações); relatos de erro salvos; o local que você escolheu para horários de sol e Lua; a identidade das mensagens próximas (um par de chaves e o nome que você escolhe), os canais em que entrou e as mensagens guardadas no aparelho; e, só se você baixar, arquivos de modelo de IA. Esses dados ficam no armazenamento do navegador ou do app (IndexedDB e Cache Storage) e somem ao limpar os dados do app ou desinstalar. Não temos acesso a eles.

**3. Quando o app usa a rede.** Só quando você inicia: (a) baixar um modelo de IA opcional do huggingface.co e carregar o runtime do cdn.jsdelivr.net — esses serviços veem seu endereço IP e metadados da requisição; nenhuma pergunta, perfil, mensagem ou localização é enviada; (b) atualização de pacotes e envio de relatos de erro existem no código, mas estão **desligados** e sem servidor configurado. Fontes, scripts, dados de países e de clima já vêm no app e não precisam de rede.

**4. Permissões.** *Câmera:* só para usar a luz como lanterna e ler QR (mensagens próximas, plano da família, leitor de QR); nenhuma foto ou vídeo é guardado ou enviado. *Localização:* só quando você pede suas coordenadas, os horários de sol/Lua da sua posição, ou para anexar a posição a um SOS que você decide enviar; nunca é enviada automaticamente. *Sensores de movimento:* só a bússola. *Vibração e tela ligada:* enquanto a luz ou um temporizador está ativo. *Mensagens de texto (SMS, app Android):* só quando você enfileira um SOS por SMS; ele é enviado pelo seu chip aos números que você digitou, com sua posição se você permitiu, e pode gerar custo; a fila fica no seu celular. *Rede local:* para um link ao vivo com um aparelho próximo (item 5).

**5. Mensagens próximas.** As mensagens são assinadas com uma chave criada no seu aparelho e podem ser criptografadas com uma senha de canal que você compartilha. Elas circulam apenas entre aparelhos que se encontram (por pacote QR/texto ou link ao vivo na mesma rede local) e podem ser **carregadas e repassadas por aparelhos de outras pessoas**; qualquer aparelho que carregue uma mensagem pública pode lê-la, e uma mensagem privada só pode ser lida por aparelhos que conhecem a senha do canal. O nome que você escolhe, seu código curto de aparelho e a hora de cada mensagem ficam visíveis a quem a recebe. Um SOS com posição compartilha essa posição com todos que receberem a mensagem. O link ao vivo troca endereços de rede local com o outro aparelho para que os dois se conectem; nenhum servidor é usado. Você pode apagar as mensagens do seu aparelho a qualquer momento; não podemos apagar cópias em aparelhos de outras pessoas. Não use o app para enviar o que você não quer que desconhecidos por perto leiam.

**5b. Círculos da família, Bluetooth e canais de localização.** Um *círculo da família* só compartilha sua posição se você ligar o compartilhamento. A posição (e o nível de bateria) é criptografada com a chave do círculo e viaja de celular em celular como as mensagens próximas; quem tem a chave do círculo consegue lê-la, e outros celulares podem carregar os dados criptografados sem lê-los. Os lugares que você salva para alertas de chegada e saída ficam só no seu celular. No Android, o compartilhamento e o Bluetooth continuam em segundo plano, com uma notificação fixa, enquanto estiverem ligados; você pode desligar ou escolher posições aproximadas a qualquer momento. O *Bluetooth* (app Android) serve só para achar e falar com celulares próximos que usam este app, e fica desligado até você ligar. Os *canais de localização* ficam desligados até você aceitar: compartilham só um código de área aproximado (geohash), nunca o GPS exato, como mensagens públicas por relays Nostr de terceiros que podem ver seu endereço IP, a menos que você ligue o roteamento por Tor (app Android), que envia o tráfego web do app pela rede Tor. Não mantemos servidor para nada disso.

**6. Backups.** Os backups exportados são criptografados no seu aparelho com uma senha que você escolhe. Não conseguimos recuperar uma senha perdida nem ler o arquivo.

**7. Crianças.** O app não coleta dados de ninguém. Os responsáveis controlam o aparelho e os dados nele.

**8. Dados e serviços de terceiros.** Os dados de países, cidades e clima vêm de conjuntos públicos (veja Sobre → Créditos). O modelo de IA opcional é fornecido pelo seu publicador, sob licença própria; ele roda no seu aparelho.

**9. Segurança.** Os dados ficam no seu aparelho, protegidos pela segurança do próprio aparelho. O app assina mensagens (Ed25519) e criptografa canais privados e backups (AES-GCM). Nenhum sistema é perfeitamente seguro.

**10. Seus direitos (LGPD, GDPR e similares).** Como o publicador não coleta nem recebe seus dados pessoais, não há o que acessar, corrigir, exportar ou excluir do nosso lado; você controla tudo no seu aparelho (Configurações → Backup, apagar mensagens, limpar dados do app). Se uma versão futura incluir servidor, esta política será atualizada antes de ativá-lo e você será consultado. *[Advogado: confirmar papéis, bases legais, transferência internacional e o contato para pedidos de proteção de dados.]*

**11. Alterações.** Publicaremos mudanças aqui e no app, com a data. **12. Contato.** [contato de privacidade — a completar.]

require('dotenv').config();

// Porta HTTP necessária para o Render (Web Service)
const http = require('http');
const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Rokori BR Bot online!');
}).listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor HTTP ativo na porta ${PORT}`);
});


const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionsBitField
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

client.once('ready', () => {
    console.log("Rokori BR Bot online como " + client.user.tag);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    if (message.content === '!ping') {
        return message.reply('🏓 Pong! Rokori BR Bot está online!');
    }

    if (message.content === '!ajuda') {
        return message.reply(
            '📋 **Rokori BR - Comandos:**\n' +
            '`!ping` - Verifica se o bot está online.\n' +
            '`!ajuda` - Mostra os comandos.\n' +
            '`!regras` - Mostra as regras.\n' +
            '`!candidatura` - Abre o painel de candidatura.'
        );
    }

    if (message.content === '!regras') {
        return message.reply(
            '📜 **Rokori BR - Regras:**\n' +
            '1. Respeite os membros.\n' +
            '2. Não faça spam.\n' +
            '3. Não envie conteúdo proibido.\n' +
            '4. Respeite a equipe.'
        );
    }

    if (message.content === '!candidatura') {
        const embed = new EmbedBuilder()
            .setTitle('📝 Candidatura Rokori BR')
            .setDescription(
                'Quer fazer parte da equipe da **Rokori BR**?\n\n' +
                'Clique no botão abaixo para preencher sua candidatura.'
            )
            .setFooter({ text: 'Rokori BR • Sistema de Candidaturas' });

        const button = new ButtonBuilder()
            .setCustomId('abrir_candidatura')
            .setLabel('Fazer candidatura')
            .setEmoji('📝')
            .setStyle(ButtonStyle.Success);

        const row = new ActionRowBuilder().addComponents(button);

        return message.channel.send({
            embeds: [embed],
            components: [row]
        });
    }
});

client.on('interactionCreate', async (interaction) => {

    // Abre o formulário
    if (interaction.isButton() && interaction.customId === 'abrir_candidatura') {
        const modal = new ModalBuilder()
            .setCustomId('formulario_candidatura')
            .setTitle('Candidatura Rokori BR');

        const nome = new TextInputBuilder()
            .setCustomId('nome')
            .setLabel('Seu nome')
            .setPlaceholder('Digite seu nome')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const idade = new TextInputBuilder()
            .setCustomId('idade')
            .setLabel('Sua idade')
            .setPlaceholder('Digite sua idade')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

        const experiencia = new TextInputBuilder()
            .setCustomId('experiencia')
            .setLabel('Experiência')
            .setPlaceholder('Conte sua experiência')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        const motivo = new TextInputBuilder()
            .setCustomId('motivo')
            .setLabel('Por que quer entrar na equipe?')
            .setPlaceholder('Explique o motivo')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(nome),
            new ActionRowBuilder().addComponents(idade),
            new ActionRowBuilder().addComponents(experiencia),
            new ActionRowBuilder().addComponents(motivo)
        );

        return interaction.showModal(modal);
    }

    // Recebe a candidatura diretamente no Discord
    if (interaction.isModalSubmit() && interaction.customId === 'formulario_candidatura') {
        const canalId = process.env.CANDIDATURAS_CHANNEL_ID;
        const cargoId = process.env.CARGO_APROVADO_ID;

        const canal = interaction.guild.channels.cache.get(canalId);

        if (!canal) {
            return interaction.reply({
                content: '❌ Não encontrei o canal de candidaturas. Confira o CANDIDATURAS_CHANNEL_ID no `.env`.',
                ephemeral: true
            });
        }

        if (!cargoId) {
            return interaction.reply({
                content: '❌ O CARGO_APROVADO_ID não está configurado no `.env`.',
                ephemeral: true
            });
        }

        const nome = interaction.fields.getTextInputValue('nome');
        const idade = interaction.fields.getTextInputValue('idade');
        const experiencia = interaction.fields.getTextInputValue('experiencia');
        const motivo = interaction.fields.getTextInputValue('motivo');

        const embed = new EmbedBuilder()
            .setTitle('📩 Nova candidatura')
            .setDescription(`Candidatura de ${interaction.user}`)
            .addFields(
                { name: '👤 Usuário', value: `${interaction.user} (${interaction.user.tag})` },
                { name: '📛 Nome', value: nome },
                { name: '🎂 Idade', value: idade },
                { name: '💼 Experiência', value: experiencia },
                { name: '🎯 Motivo', value: motivo }
            )
            .setColor(0x5865F2)
            .setFooter({ text: `ID do candidato: ${interaction.user.id}` });

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`candidatura_aprovar_${interaction.user.id}`)
                .setLabel('Aceitar')
                .setEmoji('✅')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`candidatura_recusar_${interaction.user.id}`)
                .setLabel('Recusar')
                .setEmoji('❌')
                .setStyle(ButtonStyle.Danger)
        );

        try {
            await canal.send({
                embeds: [embed],
                components: [buttons]
            });

            console.log(`Nova candidatura recebida de ${interaction.user.tag} (${interaction.user.id})`);

            return interaction.reply({
                content: '✅ Sua candidatura foi enviada! Aguarde a análise da equipe.',
                ephemeral: true
            });
        } catch (error) {
            console.error('Erro ao enviar candidatura para o Discord:', error);

            return interaction.reply({
                content: '❌ Não consegui enviar sua candidatura para o canal da equipe.',
                ephemeral: true
            });
        }
    }

    // Aceitar candidatura e dar cargo automaticamente
    if (interaction.isButton() && interaction.customId.startsWith('candidatura_aprovar_')) {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
            return interaction.reply({
                content: '❌ Você não tem permissão para aceitar candidaturas.',
                ephemeral: true
            });
        }

        const userId = interaction.customId.replace('candidatura_aprovar_', '');
        const cargoId = process.env.CARGO_APROVADO_ID;

        try {
            const membro = await interaction.guild.members.fetch(userId);
            const cargo = await interaction.guild.roles.fetch(cargoId);
            const botMember = await interaction.guild.members.fetchMe();

            if (!cargo) {
                return interaction.reply({
                    content: '❌ Não encontrei o cargo configurado no CARGO_APROVADO_ID.',
                    ephemeral: true
                });
            }

            if (!botMember) {
                return interaction.reply({
                    content: '❌ Não consegui identificar o cargo do bot no servidor.',
                    ephemeral: true
                });
            }

            // O Discord só permite que o bot gerencie cargos abaixo do cargo mais alto dele.
            const botCargo = botMember.roles.highest;

            console.log('=== HIERARQUIA DE CARGOS ===');
            console.log(`Bot: ${botCargo.name} | posição: ${botCargo.position} | ID: ${botCargo.id}`);
            console.log(`Cargo a entregar: ${cargo.name} | posição: ${cargo.position} | ID: ${cargo.id}`);

            if (cargo.managed) {
                return interaction.reply({
                    content: '❌ Esse cargo é gerenciado por uma integração e não pode ser dado pelo bot.',
                    ephemeral: true
                });
            }

            if (cargo.id === botCargo.id || cargo.position >= botCargo.position) {
                return interaction.reply({
                    content: `❌ O Discord não permite que eu dê o cargo **${cargo.name}**. Meu cargo mais alto é **${botCargo.name}** (posição ${botCargo.position}) e o cargo está na posição ${cargo.position}.`,
                    ephemeral: true
                });
            }

            await membro.roles.add(cargo, `Candidatura aprovada por ${interaction.user.tag}`);

            const novoEmbed = EmbedBuilder.from(interaction.message.embeds[0])
                .setColor(0x57F287)
                .setTitle('✅ Candidatura aprovada')
                .addFields({
                    name: '👮 Aprovada por',
                    value: `${interaction.user}`
                });

            const disabledButtons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('candidatura_aprovada_finalizada')
                    .setLabel('Aprovada')
                    .setEmoji('✅')
                    .setStyle(ButtonStyle.Success)
                    .setDisabled(true),
                new ButtonBuilder()
                    .setCustomId('candidatura_recusada_finalizada')
                    .setLabel('Recusar')
                    .setEmoji('❌')
                    .setStyle(ButtonStyle.Danger)
                    .setDisabled(true)
            );

            await interaction.update({
                embeds: [novoEmbed],
                components: [disabledButtons]
            });

            console.log(`Candidatura aprovada: ${membro.user.tag} recebeu o cargo ${cargo.name}`);
        } catch (error) {
            console.error('Erro ao aprovar candidatura:', error);

            if (!interaction.replied && !interaction.deferred) {
                return interaction.reply({
                    content: '❌ Não consegui dar o cargo ao candidato. Confira as permissões e a posição do cargo do bot.',
                    ephemeral: true
                });
            }
        }
    }

    // Recusar candidatura
    if (interaction.isButton() && interaction.customId.startsWith('candidatura_recusar_')) {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
            return interaction.reply({
                content: '❌ Você não tem permissão para recusar candidaturas.',
                ephemeral: true
            });
        }

        const novoEmbed = EmbedBuilder.from(interaction.message.embeds[0])
            .setColor(0xED4245)
            .setTitle('❌ Candidatura recusada')
            .addFields({
                name: '👮 Recusada por',
                value: `${interaction.user}`
            });

        const disabledButtons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('candidatura_aprovada_finalizada')
                .setLabel('Aceitar')
                .setEmoji('✅')
                .setStyle(ButtonStyle.Success)
                .setDisabled(true),
            new ButtonBuilder()
                .setCustomId('candidatura_recusada_finalizada')
                .setLabel('Recusada')
                .setEmoji('❌')
                .setStyle(ButtonStyle.Danger)
                .setDisabled(true)
        );

        return interaction.update({
            embeds: [novoEmbed],
            components: [disabledButtons]
        });
    }
});

client.login(process.env.DISCORD_TOKEN);

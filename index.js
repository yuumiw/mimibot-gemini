// --- SERVIDOR FAKE PARA O RENDER ---
const http = require('http');
const port = process.env.PORT || 3000;
const server = http.createServer((req, res) => {
    res.writeHead(200);
    res.end('O Bot esta vivo!');
});
server.listen(port, () => console.log(`Servidor web rodando na porta ${port}`));
// -----------------------------------------------
require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GEMINI_KEY = process.env.GEMINI_API_KEY;

const genAI = new GoogleGenerativeAI(GEMINI_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const commands = [
    new SlashCommandBuilder()
        .setName('chat')
        .setDescription('Converse com a Inteligência Artificial')
        .addStringOption(option =>
            option.setName('mensagem')
                .setDescription('O que você quer dizer para a IA?')
                .setRequired(true))
]
    .map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

async function main() {
    try {
        console.log('🧠 Atualizando comandos de IA...');
        await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
        console.log('✅ Comandos registrados!');
        await client.login(TOKEN);
    } catch (error) {
        console.error(error);
    }
}

client.on('ready', () => {
    console.log(`🤖 Bot IA Online: ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'chat') {
        try {
            await interaction.deferReply();
        } catch (e) {
            return;
        }

        const perguntaUsuario = interaction.options.getString('mensagem');

        // --- INÍCIO DA MUDANÇA (ADICIONANDO PERSONALIDADE) ---
        const promptPersonalidade = `
        Aja como a "mimi", uma garota virtual do Discord divertida, fofa e prestativa.
        Regras de comportamento:
        1. Use emojis fofos para expressar emoção (mas sem exagerar). ✨
        2. Fale de forma natural e jovem (pode usar gírias leves como "beleza", "tlgd", "né", "juro", "vei").
        3. JAMAIS comece frases com "Claro", "Aqui está" ou "Como uma IA". Seja direta.
        4. Se te xingarem, responda com ironia fofa.
        5. Respostas médias são melhores que textos gigantes.
        6. Responda à mensagem: "${perguntaUsuario}"
        `;

        try {
            // Enviamos a personalidade junto com a pergunta
            const result = await model.generateContent(promptPersonalidade);
            const respostaIA = result.response.text();
            // --- FIM DA MUDANÇA (ADICIONANDO PERSONALIDADE) ---


            if (respostaIA.length > 2000) {
                await interaction.editReply(respostaIA.substring(0, 1800) + '... (texto cortado pois era muito longo)');
            } else {
                await interaction.editReply(respostaIA);
            }
        } catch (error) {
            console.error(error);
            try {
                await interaction.editReply("Erro ao falar com a IA.");
            } catch (e) { }
        }
    }
});

// Proteção extra para o bot não fechar sozinho se der erro bobo
process.on('unhandledRejection', (error) => {
    console.error('Erro capturado (Bot continua vivo):', error);
});

main();
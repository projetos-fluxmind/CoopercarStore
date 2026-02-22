import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'coopercar.db');

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database.Database;

export function getDb(): Database.Database {
    if (!db) {
        db = new Database(DB_PATH);
        db.pragma('journal_mode = WAL');
        db.pragma('foreign_keys = ON');
        initializeSchema();
    }
    return db;
}

function initializeSchema() {
    const database = db;

    database.exec(`
    CREATE TABLE IF NOT EXISTS lojas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cnpj TEXT UNIQUE NOT NULL,
      inscricao_estadual TEXT,
      endereco_cep TEXT,
      endereco_rua TEXT,
      endereco_numero TEXT,
      endereco_complemento TEXT,
      endereco_bairro TEXT,
      endereco_cidade TEXT NOT NULL,
      endereco_estado TEXT NOT NULL,
      telefone TEXT,
      email TEXT,
      gerente_id INTEGER,
      status TEXT DEFAULT 'ativa' CHECK(status IN ('ativa','inativa')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cpf TEXT,
      email TEXT UNIQUE NOT NULL,
      senha_hash TEXT NOT NULL,
      telefone TEXT,
      perfil TEXT NOT NULL CHECK(perfil IN ('gestor','gerente','vendedor')),
      loja_id INTEGER REFERENCES lojas(id),
      meta_mensal REAL DEFAULT 0,
      foto_url TEXT,
      status TEXT DEFAULT 'ativo' CHECK(status IN ('ativo','inativo')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      icone TEXT,
      cor TEXT
    );

    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      codigo_interno TEXT UNIQUE,
      codigo_barras TEXT,
      categoria_id INTEGER REFERENCES categorias(id),
      marca TEXT NOT NULL,
      descricao TEXT,
      especificacoes TEXT DEFAULT '{}',
      preco_custo REAL DEFAULT 0,
      preco_venda REAL DEFAULT 0,
      foto_url TEXT,
      estoque_minimo_padrao INTEGER DEFAULT 5,
      status TEXT DEFAULT 'ativo' CHECK(status IN ('ativo','inativo')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS estoque (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      loja_id INTEGER NOT NULL REFERENCES lojas(id),
      quantidade_atual INTEGER DEFAULT 0,
      quantidade_minima INTEGER DEFAULT 5,
      updated_at TEXT DEFAULT (datetime('now')),
      UNIQUE(produto_id, loja_id)
    );

    CREATE TABLE IF NOT EXISTS vendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo_venda TEXT UNIQUE NOT NULL,
      loja_id INTEGER NOT NULL REFERENCES lojas(id),
      vendedor_id INTEGER NOT NULL REFERENCES usuarios(id),
      cliente_nome TEXT NOT NULL,
      cliente_cpf_cnpj TEXT,
      cliente_telefone TEXT,
      cliente_email TEXT,
      subtotal REAL NOT NULL,
      desconto_valor REAL DEFAULT 0,
      desconto_percentual REAL DEFAULT 0,
      valor_total REAL NOT NULL,
      forma_pagamento TEXT NOT NULL,
      parcelas INTEGER DEFAULT 1,
      valor_recebido REAL,
      troco REAL DEFAULT 0,
      observacoes TEXT,
      numero_nf TEXT,
      status TEXT DEFAULT 'concluida' CHECK(status IN ('concluida','cancelada')),
      motivo_cancelamento TEXT,
      cancelada_por INTEGER REFERENCES usuarios(id),
      cancelada_em TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS itens_venda (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venda_id INTEGER NOT NULL REFERENCES vendas(id),
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      quantidade INTEGER NOT NULL,
      preco_unitario REAL NOT NULL,
      subtotal REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS movimentacao_estoque (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      loja_id INTEGER NOT NULL REFERENCES lojas(id),
      tipo TEXT NOT NULL CHECK(tipo IN ('entrada','saida','transferencia_entrada','transferencia_saida','ajuste')),
      quantidade INTEGER NOT NULL,
      quantidade_anterior INTEGER,
      quantidade_posterior INTEGER,
      motivo TEXT,
      referencia_id INTEGER,
      usuario_id INTEGER REFERENCES usuarios(id),
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notas_fiscais (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venda_id INTEGER NOT NULL REFERENCES vendas(id),
      loja_id INTEGER NOT NULL REFERENCES lojas(id),
      numero_nf TEXT NOT NULL,
      serie TEXT DEFAULT '001',
      chave_acesso TEXT,
      valor_total REAL NOT NULL,
      status TEXT DEFAULT 'emitida' CHECK(status IN ('emitida','cancelada')),
      motivo_cancelamento TEXT,
      cancelada_por INTEGER REFERENCES usuarios(id),
      cancelada_em TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fornecedores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      razao_social TEXT NOT NULL,
      nome_fantasia TEXT,
      cnpj TEXT UNIQUE NOT NULL,
      inscricao_estadual TEXT,
      endereco TEXT,
      contato TEXT,
      telefone TEXT,
      email TEXT,
      categorias_fornecidas TEXT DEFAULT '[]',
      observacoes TEXT,
      status TEXT DEFAULT 'ativo' CHECK(status IN ('ativo','inativo')),
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS entradas_mercadoria (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fornecedor_id INTEGER REFERENCES fornecedores(id),
      loja_id INTEGER NOT NULL REFERENCES lojas(id),
      numero_nf_fornecedor TEXT,
      valor_total REAL DEFAULT 0,
      usuario_id INTEGER REFERENCES usuarios(id),
      observacoes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS itens_entrada (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entrada_id INTEGER NOT NULL REFERENCES entradas_mercadoria(id),
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      quantidade INTEGER NOT NULL,
      preco_custo_unitario REAL NOT NULL,
      subtotal REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transferencias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      loja_origem_id INTEGER NOT NULL REFERENCES lojas(id),
      loja_destino_id INTEGER NOT NULL REFERENCES lojas(id),
      usuario_id INTEGER REFERENCES usuarios(id),
      status TEXT DEFAULT 'concluida',
      observacoes TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS itens_transferencia (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transferencia_id INTEGER NOT NULL REFERENCES transferencias(id),
      produto_id INTEGER NOT NULL REFERENCES produtos(id),
      quantidade INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS logs_auditoria (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER REFERENCES usuarios(id),
      loja_id INTEGER REFERENCES lojas(id),
      acao TEXT NOT NULL,
      tabela_afetada TEXT,
      registro_id INTEGER,
      dados_anteriores TEXT,
      dados_novos TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS configuracoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chave TEXT UNIQUE NOT NULL,
      valor TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

    // Seed data if empty
    const lojaCount = database.prepare('SELECT COUNT(*) as count FROM lojas').get() as { count: number };
    if (lojaCount.count === 0) {
        seedData(database);
    }
}

function seedData(database: Database.Database) {
    console.log('Seeding database with demo data...');

    // Insert Lojas
    const insertLoja = database.prepare(`
    INSERT INTO lojas (nome, cnpj, inscricao_estadual, endereco_cep, endereco_rua, endereco_numero, endereco_bairro, endereco_cidade, endereco_estado, telefone, email, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativa')
  `);

    const loja1 = insertLoja.run('Pneus & Cia Centro', '12.345.678/0001-90', '111.222.333.444', '01310-100', 'Av. Paulista', '1000', 'Bela Vista', 'São Paulo', 'SP', '(11) 3333-1111', 'centro@pneusecia.com');
    const loja2 = insertLoja.run('Pneus & Cia Norte', '12.345.678/0002-71', '222.333.444.555', '13010-050', 'Rua Conceição', '500', 'Centro', 'Campinas', 'SP', '(19) 3333-2222', 'norte@pneusecia.com');
    const loja3 = insertLoja.run('Pneus & Cia Litoral', '12.345.678/0003-52', '333.444.555.666', '11010-020', 'Av. Ana Costa', '200', 'Gonzaga', 'Santos', 'SP', '(13) 3333-3333', 'litoral@pneusecia.com');

    const lojaIds = [Number(loja1.lastInsertRowid), Number(loja2.lastInsertRowid), Number(loja3.lastInsertRowid)];

    // Insert Categorias
    const insertCat = database.prepare(`INSERT INTO categorias (nome, descricao, icone, cor) VALUES (?, ?, ?, ?)`);
    const cat1 = insertCat.run('Pneus', 'Pneus para carro, moto e caminhonete', 'circle', '#1565c0');
    const cat2 = insertCat.run('Óleos Lubrificantes', 'Óleos para motor de carro e moto', 'droplet', '#f9a825');
    const cat3 = insertCat.run('Baterias', 'Baterias para carro e moto', 'battery', '#2e7d32');
    const cat4 = insertCat.run('Kit Relação Moto', 'Kits de corrente, coroa e pinhão', 'settings', '#6a1b9a');
    const cat5 = insertCat.run('Aditivo para Radiador', 'Aditivos para sistema de arrefecimento', 'thermometer', '#c62828');
    const cat6 = insertCat.run('Água Demineralizada', 'Água desmineralizada para diversas aplicações', 'droplets', '#0277bd');

    const catIds = {
        pneus: Number(cat1.lastInsertRowid),
        oleos: Number(cat2.lastInsertRowid),
        baterias: Number(cat3.lastInsertRowid),
        kits: Number(cat4.lastInsertRowid),
        aditivos: Number(cat5.lastInsertRowid),
        agua: Number(cat6.lastInsertRowid),
    };

    // Insert Produtos
    const insertProd = database.prepare(`
    INSERT INTO produtos (nome, codigo_interno, categoria_id, marca, descricao, especificacoes, preco_custo, preco_venda, estoque_minimo_padrao, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ativo')
  `);

    const produtos = [
        // Pneus
        { nome: 'Pneu 175/70R13 Carro', cod: 'PNE001', catId: catIds.pneus, marca: 'Pirelli', desc: 'Pneu Phantom para carro', spec: JSON.stringify({ aro: 13, medida: '175/70R13', veiculo: 'Carro', indice_carga: '82', indice_velocidade: 'T' }), custo: 180, venda: 280 },
        { nome: 'Pneu 195/55R15 Carro', cod: 'PNE002', catId: catIds.pneus, marca: 'Goodyear', desc: 'Pneu EfficientGrip Performance', spec: JSON.stringify({ aro: 15, medida: '195/55R15', veiculo: 'Carro', indice_carga: '85', indice_velocidade: 'H' }), custo: 280, venda: 420 },
        { nome: 'Pneu 205/55R16 Carro', cod: 'PNE003', catId: catIds.pneus, marca: 'Continental', desc: 'Pneu ContiPremiumContact 6', spec: JSON.stringify({ aro: 16, medida: '205/55R16', veiculo: 'Carro', indice_carga: '91', indice_velocidade: 'V' }), custo: 350, venda: 530 },
        { nome: 'Pneu 100/80R17 Moto', cod: 'PNE004', catId: catIds.pneus, marca: 'Michelin', desc: 'Pneu Pilot Street para moto', spec: JSON.stringify({ aro: 17, medida: '100/80R17', veiculo: 'Moto', indice_carga: '52', indice_velocidade: 'P' }), custo: 200, venda: 320 },
        { nome: 'Pneu 265/70R17 Caminhonete', cod: 'PNE005', catId: catIds.pneus, marca: 'Bridgestone', desc: 'Pneu Dueler AT para caminhonete', spec: JSON.stringify({ aro: 17, medida: '265/70R17', veiculo: 'Caminhonete', indice_carga: '115', indice_velocidade: 'S' }), custo: 550, venda: 820 },
        { nome: 'Pneu 185/65R14 Carro', cod: 'PNE006', catId: catIds.pneus, marca: 'Firestone', desc: 'Pneu TZ300 para carro', spec: JSON.stringify({ aro: 14, medida: '185/65R14', veiculo: 'Carro', indice_carga: '86', indice_velocidade: 'H' }), custo: 210, venda: 330 },

        // Óleos
        { nome: 'Óleo Motor 5W30 Sintético 4L', cod: 'OLE001', catId: catIds.oleos, marca: 'Mobil', desc: 'Óleo sintético 5W30 para motor a gasolina/flex', spec: JSON.stringify({ viscosidade: '5W30', tipo: 'Sintético', veiculo: 'Carro', litragem: '4L' }), custo: 85, venda: 135 },
        { nome: 'Óleo Motor 10W40 Semissintético 4L', cod: 'OLE002', catId: catIds.oleos, marca: 'Castrol', desc: 'Óleo semissintético para carros modernos', spec: JSON.stringify({ viscosidade: '10W40', tipo: 'Semissintético', veiculo: 'Carro', litragem: '4L' }), custo: 65, venda: 105 },
        { nome: 'Óleo Motor 15W40 Mineral 20L', cod: 'OLE003', catId: catIds.oleos, marca: 'Petronas', desc: 'Óleo mineral para frotas e veículos mais antigos', spec: JSON.stringify({ viscosidade: '15W40', tipo: 'Mineral', veiculo: 'Carro', litragem: '20L' }), custo: 180, venda: 270 },
        { nome: 'Óleo Moto 4T 10W40 1L', cod: 'OLE004', catId: catIds.oleos, marca: 'Shell', desc: 'Óleo para motor de moto 4 tempos', spec: JSON.stringify({ viscosidade: '10W40', tipo: 'Semissintético', veiculo: 'Moto', litragem: '1L' }), custo: 22, venda: 38 },

        // Baterias
        { nome: 'Bateria 60Ah Carro', cod: 'BAT001', catId: catIds.baterias, marca: 'Moura', desc: 'Bateria 60Ah para carros médios', spec: JSON.stringify({ amperagem: '60Ah', veiculo: 'Carro', dimensoes: '242x175x190' }), custo: 350, venda: 520 },
        { nome: 'Bateria 70Ah Carro', cod: 'BAT002', catId: catIds.baterias, marca: 'Heliar', desc: 'Bateria 70Ah para carros maiores e SUVs', spec: JSON.stringify({ amperagem: '70Ah', veiculo: 'Carro', dimensoes: '260x175x220' }), custo: 420, venda: 640 },
        { nome: 'Bateria 5Ah Moto', cod: 'BAT003', catId: catIds.baterias, marca: 'Bosch', desc: 'Bateria para motos pequenas e médias', spec: JSON.stringify({ amperagem: '5Ah', veiculo: 'Moto', dimensoes: '114x50x106' }), custo: 120, venda: 195 },

        // Kit Relação
        { nome: 'Kit Relação CG 160 Original', cod: 'KIT001', catId: catIds.kits, marca: 'Cofap', desc: 'Kit completo corrente, coroa e pinhão para Honda CG 160', spec: JSON.stringify({ modelo_moto: 'CG 160', dentes_coroa: '41', dentes_pinhao: '14', marca_corrente: 'Cofap' }), custo: 85, venda: 135 },
        { nome: 'Kit Relação XRE 300', cod: 'KIT002', catId: catIds.kits, marca: 'Cofap', desc: 'Kit para Honda XRE 300', spec: JSON.stringify({ modelo_moto: 'XRE 300', dentes_coroa: '44', dentes_pinhao: '14', marca_corrente: 'Cofap' }), custo: 110, venda: 175 },
        { nome: 'Kit Relação Fazer 250', cod: 'KIT003', catId: catIds.kits, marca: 'Brandy', desc: 'Kit para Yamaha Fazer 250', spec: JSON.stringify({ modelo_moto: 'Fazer 250', dentes_coroa: '44', dentes_pinhao: '14', marca_corrente: 'Brandy' }), custo: 95, venda: 155 },

        // Aditivos
        { nome: 'Aditivo Radiador Concentrado 1L', cod: 'ADI001', catId: catIds.aditivos, marca: 'Radiex', desc: 'Aditivo concentrado para radiador - cor verde', spec: JSON.stringify({ tipo: 'Concentrado', cor: 'Verde', litragem: '1L' }), custo: 18, venda: 32 },
        { nome: 'Aditivo Radiador Pronto Uso 5L', cod: 'ADI002', catId: catIds.aditivos, marca: 'Paraflu', desc: 'Aditivo pronto para uso no radiador', spec: JSON.stringify({ tipo: 'Pronto uso', cor: 'Azul', litragem: '5L' }), custo: 45, venda: 75 },

        // Água Demineralizada
        { nome: 'Água Demineralizada 1L', cod: 'AGU001', catId: catIds.agua, marca: 'Quimatic', desc: 'Água desmineralizada para baterias e radiadores', spec: JSON.stringify({ litragem: '1L' }), custo: 3, venda: 8 },
        { nome: 'Água Demineralizada 5L', cod: 'AGU002', catId: catIds.agua, marca: 'Quimatic', desc: 'Água desmineralizada galão 5 litros', spec: JSON.stringify({ litragem: '5L' }), custo: 12, venda: 22 },
    ];

    const prodIds: number[] = [];
    for (const p of produtos) {
        const r = insertProd.run(p.nome, p.cod, p.catId, p.marca, p.desc, p.spec, p.custo, p.venda, 5);
        prodIds.push(Number(r.lastInsertRowid));
    }

    // Insert Usuarios
    const hashSync = (pwd: string) => bcrypt.hashSync(pwd, 10);

    const insertUser = database.prepare(`
    INSERT INTO usuarios (nome, cpf, email, senha_hash, telefone, perfil, loja_id, meta_mensal, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ativo')
  `);

    const gestor = insertUser.run('Administrador', '000.000.000-00', 'admin@pneusecia.com', hashSync('Admin@2024'), '(11) 99999-0000', 'gestor', null, 0);
    const gerente1 = insertUser.run('Pedro Santos', '111.222.333-44', 'pedro.santos@pneusecia.com', hashSync('Gerente@2024'), '(19) 98888-1111', 'gerente', lojaIds[1], 35000);
    const gerente2 = insertUser.run('João Ferreira', '222.333.444-55', 'joao.ferreira@pneusecia.com', hashSync('Gerente@2024'), '(13) 97777-2222', 'gerente', lojaIds[2], 32000);
    const vendedor1 = insertUser.run('Carlos Silva', '333.444.555-66', 'carlos.silva@pneusecia.com', hashSync('Vendedor@2024'), '(11) 96666-3333', 'vendedor', lojaIds[0], 30000);
    const vendedor2 = insertUser.run('Ana Oliveira', '444.555.666-77', 'ana.oliveira@pneusecia.com', hashSync('Vendedor@2024'), '(11) 95555-4444', 'vendedor', lojaIds[0], 28000);
    const vendedor3 = insertUser.run('Maria Costa', '555.666.777-88', 'maria.costa@pneusecia.com', hashSync('Vendedor@2024'), '(19) 94444-5555', 'vendedor', lojaIds[1], 25000);

    const userIds = {
        gestor: Number(gestor.lastInsertRowid),
        gerente1: Number(gerente1.lastInsertRowid),
        gerente2: Number(gerente2.lastInsertRowid),
        vendedor1: Number(vendedor1.lastInsertRowid),
        vendedor2: Number(vendedor2.lastInsertRowid),
        vendedor3: Number(vendedor3.lastInsertRowid),
    };

    // Update lojas with gerentes
    database.prepare('UPDATE lojas SET gerente_id = ? WHERE id = ?').run(userIds.gerente1, lojaIds[1]);
    database.prepare('UPDATE lojas SET gerente_id = ? WHERE id = ?').run(userIds.gerente2, lojaIds[2]);

    // Insert Fornecedores
    const insertForn = database.prepare(`
    INSERT INTO fornecedores (razao_social, nome_fantasia, cnpj, contato, telefone, email, categorias_fornecidas, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ativo')
  `);
    const forn1 = insertForn.run('Distribuidora Pneus Brasil Ltda', 'PneusBrasil', '98.765.432/0001-10', 'Roberto Lima', '(11) 3333-9999', 'contato@pneusbrasil.com', JSON.stringify(['Pneus']));
    const forn2 = insertForn.run('Lubrificantes do Sul S/A', 'LubSul', '87.654.321/0001-20', 'Fernanda Gomes', '(11) 4444-8888', 'vendas@lubsul.com', JSON.stringify(['Óleos Lubrificantes']));
    const forn3 = insertForn.run('Auto Peças Completa Ltda', 'AutoCompleta', '76.543.210/0001-30', 'Marcelo Nunes', '(11) 5555-7777', 'comercial@autocompleta.com', JSON.stringify(['Baterias', 'Kit Relação Moto', 'Aditivo para Radiador', 'Água Demineralizada']));

    // Insert Estoque - distribute quantities across lojas
    const insertEstoque = database.prepare(`
    INSERT OR IGNORE INTO estoque (produto_id, loja_id, quantidade_atual, quantidade_minima)
    VALUES (?, ?, ?, ?)
  `);

    // Quantities: [loja1, loja2, loja3]
    const qtdPorLoja: { [key: number]: number[] } = {
        0: [12, 8, 5],   // Pneu 175/70R13
        1: [6, 4, 2],    // Pneu 195/55R15
        2: [8, 5, 3],    // Pneu 205/55R16
        3: [10, 7, 4],   // Pneu Moto
        4: [4, 2, 1],    // Pneu Caminhonete
        5: [0, 6, 3],    // Pneu 185/65R14 - ZERADO na loja1!
        6: [20, 15, 12], // Óleo 5W30
        7: [18, 12, 8],  // Óleo 10W40
        8: [5, 3, 2],    // Óleo 15W40 20L
        9: [30, 25, 20], // Óleo Moto
        10: [6, 4, 5],   // Bateria 60Ah
        11: [4, 3, 2],   // Bateria 70Ah
        12: [8, 6, 4],   // Bateria Moto
        13: [10, 8, 6],  // Kit CG 160
        14: [5, 4, 3],   // Kit XRE 300
        15: [4, 3, 2],   // Kit Fazer 250
        16: [15, 12, 10],// Aditivo 1L
        17: [8, 6, 4],   // Aditivo 5L
        18: [25, 20, 15],// Água 1L
        19: [10, 8, 5],  // Água 5L
    };

    for (let i = 0; i < prodIds.length; i++) {
        for (let j = 0; j < lojaIds.length; j++) {
            const qtd = qtdPorLoja[i]?.[j] ?? 5;
            const minimo = i < 6 ? 3 : 5; // pneus têm mínimo menor
            insertEstoque.run(prodIds[i], lojaIds[j], qtd, minimo);
        }
    }

    // Generate sales for last 3 months
    const insertVenda = database.prepare(`
    INSERT INTO vendas (codigo_venda, loja_id, vendedor_id, cliente_nome, cliente_cpf_cnpj, cliente_telefone, 
    subtotal, desconto_valor, desconto_percentual, valor_total, forma_pagamento, parcelas, numero_nf, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'concluida', ?)
  `);

    const insertItemVenda = database.prepare(`
    INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, subtotal)
    VALUES (?, ?, ?, ?, ?)
  `);

    const insertNF = database.prepare(`
    INSERT INTO notas_fiscais (venda_id, loja_id, numero_nf, serie, chave_acesso, valor_total, status, created_at)
    VALUES (?, ?, ?, '001', ?, ?, 'emitida', ?)
  `);

    const insertMov = database.prepare(`
    INSERT INTO movimentacao_estoque (produto_id, loja_id, tipo, quantidade, quantidade_anterior, quantidade_posterior, motivo, referencia_id, usuario_id, created_at)
    VALUES (?, ?, 'saida', ?, ?, ?, 'Venda', ?, ?, ?)
  `);

    const clientes = [
        { nome: 'Roberto Alves', cpf: '123.456.789-01', tel: '(11) 98765-4321' },
        { nome: 'Fernanda Lima', cpf: '234.567.890-12', tel: '(11) 97654-3210' },
        { nome: 'Marcos Souza', cpf: '345.678.901-23', tel: '(19) 96543-2109' },
        { nome: 'Juliana Costa', cpf: '456.789.012-34', tel: '(13) 95432-1098' },
        { nome: 'Ricardo Nunes', cpf: '567.890.123-45', tel: '(11) 94321-0987' },
        { nome: 'Camila Rodrigues', cpf: '678.901.234-56', tel: '(19) 93210-9876' },
        { nome: 'André Martins', cpf: '789.012.345-67', tel: '(13) 92109-8765' },
        { nome: 'Patrícia Santos', cpf: '890.123.456-78', tel: '(11) 91098-7654' },
        { nome: 'Consumidor Final', cpf: '', tel: '' },
        { nome: 'Loja de Pneus ABC', cpf: '11.222.333/0001-44', tel: '(11) 3456-7890' },
    ];

    const formasPag = ['PIX', 'Cartão de Crédito', 'Cartão de Débito', 'Dinheiro', 'Boleto'];
    const nfCounters: { [key: number]: number } = { [lojaIds[0]]: 0, [lojaIds[1]]: 0, [lojaIds[2]]: 0 };

    // Loja code mapping
    const lojaCodes: { [key: number]: string } = {
        [lojaIds[0]]: 'CTR',
        [lojaIds[1]]: 'NRT',
        [lojaIds[2]]: 'LIT'
    };

    const vendedoresPorLoja: { [key: number]: number[] } = {
        [lojaIds[0]]: [userIds.vendedor1, userIds.vendedor2],
        [lojaIds[1]]: [userIds.gerente1, userIds.vendedor3],
        [lojaIds[2]]: [userIds.gerente2],
    };

    let vendaSeq: { [key: string]: number } = {};

    // Generate 60 sales over last 3 months
    for (let i = 0; i < 60; i++) {
        // Random date in last 90 days
        const daysAgo = Math.floor(Math.random() * 90);
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        date.setHours(Math.floor(Math.random() * 10) + 8, Math.floor(Math.random() * 60), 0);
        const dateStr = date.toISOString().replace('T', ' ').substring(0, 19);

        const lojaId = lojaIds[Math.floor(Math.random() * lojaIds.length)];
        const vendedores = vendedoresPorLoja[lojaId];
        const vendedorId = vendedores[Math.floor(Math.random() * vendedores.length)];
        const cliente = clientes[Math.floor(Math.random() * clientes.length)];

        const anoMes = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
        const seqKey = `${lojaCodes[lojaId]}-${anoMes}`;
        vendaSeq[seqKey] = (vendaSeq[seqKey] || 0) + 1;
        const codigoVenda = `${seqKey}-${String(vendaSeq[seqKey]).padStart(4, '0')}`;

        // Random 1-3 products
        const numItems = Math.floor(Math.random() * 3) + 1;
        const selectedProds: Set<number> = new Set();
        while (selectedProds.size < Math.min(numItems, prodIds.length)) {
            selectedProds.add(Math.floor(Math.random() * prodIds.length));
        }

        let subtotal = 0;
        const items: { prodIdx: number, qty: number, price: number }[] = [];
        for (const prodIdx of selectedProds) {
            const qty = Math.floor(Math.random() * 3) + 1;
            const price = produtos[prodIdx].venda;
            subtotal += qty * price;
            items.push({ prodIdx, qty, price });
        }

        const discPct = Math.random() < 0.3 ? Math.floor(Math.random() * 8) : 0;
        const discVal = subtotal * (discPct / 100);
        const total = subtotal - discVal;
        const nfNum = String(++nfCounters[lojaId]).padStart(6, '0');
        const chaveAcesso = Array.from({ length: 44 }, () => Math.floor(Math.random() * 10)).join('');
        const formaPag = formasPag[Math.floor(Math.random() * formasPag.length)];
        const parcelas = formaPag === 'Cartão de Crédito' ? Math.floor(Math.random() * 6) + 1 : 1;

        const vendaResult = insertVenda.run(
            codigoVenda, lojaId, vendedorId,
            cliente.nome, cliente.cpf, cliente.tel,
            subtotal, discVal, discPct, total,
            formaPag, parcelas, nfNum, dateStr
        );
        const vendaId = Number(vendaResult.lastInsertRowid);

        for (const item of items) {
            insertItemVenda.run(vendaId, prodIds[item.prodIdx], item.qty, item.price, item.qty * item.price);
        }

        insertNF.run(vendaId, lojaId, nfNum, chaveAcesso, total, dateStr);
    }

    // Insert log
    database.prepare(`
    INSERT INTO logs_auditoria (usuario_id, acao, tabela_afetada, dados_novos, ip_address, created_at)
    VALUES (?, 'Sistema inicializado com dados de demonstração', 'sistema', '{"seed": true}', '127.0.0.1', datetime('now'))
  `).run(userIds.gestor);

    console.log('Database seeded successfully!');
}

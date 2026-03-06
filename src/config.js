require('dotenv').config();

const config = {
    //区块链网络配置
    network: {
        rpcUrl: process.env.BSC_RPC_URL || 'https://data-seed-prebsc-1-s1.binance.org:8545',
        chainId: parseInt(process.env.CHAIN_ID || '97'),
        name: parseInt(process.env.CHAIN_ID || '97') === 56 ? 'BSC Mainnet' : 'BSC Testnet'
    },
    wallet: {
        privateKey: process.env.PRIVATE_KEY
    },
    contract: {
        address: process.env.CONTRACT_ADDRESS
    },
    transaction: {
        gasPrice: process.env.GAS_PRICE || '5',
        gasLimit: process.env.GAS_LIMIT || '300000'
    }
};


function validateConfig() {
    const errors = [];
    
    //检查私钥
    if (!config.wallet.privateKey) {
        // 没有配置私钥
        errors.push(' 缺少 PRIVATE_KEY：请在 .env 文件中设置你的钱包私钥');
    } else if (!config.wallet.privateKey.startsWith('0x') || config.wallet.privateKey.length !== 66) {
        // 私钥格式错误
        errors.push(' PRIVATE_KEY 格式错误：必须以 0x 开头，共 66 个字符（0x + 64位私钥）');
    }
    
    if (!config.contract.address) {
        errors.push(' 缺少 CONTRACT_ADDRESS：请在 .env 文件中设置合约地址');
    } else if (!config.contract.address.startsWith('0x') || config.contract.address.length !== 42) {
        errors.push(' CONTRACT_ADDRESS 格式错误：必须是 42 个字符的以太坊地址格式');
    }
    
    if (!config.network.rpcUrl) {
        errors.push(' 缺少 BSC_RPC_URL：请在 .env 文件中设置 RPC 节点地址');
    }
    
    if (errors.length > 0) {
        console.error('\n========== 配置错误 ==========');
        errors.forEach(error => console.error(error));
        process.exit(1);
    }
    
    console.log(' 配置验证通过');
}


/**
 * 导出配置对象和验证函数
 */
module.exports = {
    config,
    validateConfig
};

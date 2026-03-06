const { ethers } = require('ethers');
const { config } = require('./config');

/**
 * 辅助函数：获取区块浏览器 URL
 */
const getExplorerUrl = (txHash) => {
    const isMainnet = config.network.chainId === 56;
    const baseUrl = isMainnet ? 'https://bscscan.com' : 'https://testnet.bscscan.com';
    return `${baseUrl}/tx/${txHash}`;
};


//导入合约 ABI
const { abi } = require('./abis/sampleABI.json');


class ContractService {

    //构造函数
    constructor() {
        console.log(`🌐 正在连接到 ${config.network.name}...`);
        
        /**
         * 创建 Provider
         * - 发送 RPC 请求到区块链节点
         * - 接收节点的响应
         * - 管理连接
         */
        this.provider = new ethers.JsonRpcProvider(config.network.rpcUrl, {
            chainId: config.network.chainId,
            name: config.network.name
        });
        
        /**
         * 创建 Wallet（钱包）
         */
        this.wallet = new ethers.Wallet(config.wallet.privateKey, this.provider);
        
        // 打印钱包地址（可以公开分享，类似银行卡号）
        console.log(`  连接成功！钱包地址: ${this.wallet.address}`);
        
        /**
         * 创建 Contract 实例
         * 它是智能合约在 JavaScript 中的代理对象
         * 通过它可以调用合约的函数
         */
        this.contract = new ethers.Contract(
            config.contract.address,  // 合约地址
            abi,                       // 合约 ABI
            this.wallet                // 签名者（带私钥的钱包）
        );
        
        // 合约信息默认值，异步加载后会更新
        this.contractName = null;
        this.contractSymbol = null;
        this.contractDecimals = 18;
        
        console.log(`  合约已加载: ${config.contract.address}`);
    }
    
    /**
     * 加载合约基本信息（名称、符号、精度）
     * 必须在查询前调用，确保信息已加载
     */
    async loadContractInfo() {
        // 如果已经加载过，直接返回
        if (this.contractName !== null) {
            return;
        }
        
        // 检查是否有手动配置的合约信息
        if (process.env.CONTRACT_NAME && process.env.CONTRACT_SYMBOL) {
            this.contractName = process.env.CONTRACT_NAME;
            this.contractSymbol = process.env.CONTRACT_SYMBOL;
            this.contractDecimals = parseInt(process.env.CONTRACT_DECIMALS || '18');
            console.log(`   使用手动配置的合约信息: ${this.contractName} (${this.contractSymbol})`);
            return;
        }
        
        try {
            // 获取合约名称和代币符号
            this.contractName = await this.contract.name();
            this.contractSymbol = await this.contract.symbol();
            this.contractDecimals = await this.contract.decimals();
        } catch (error) {
            // 如果合约没有 name/symbol 函数，使用默认值
            this.contractName = 'Unknown Contract';
            this.contractSymbol = 'TOKEN';
            this.contractDecimals = 18;
            console.log(`  无法从合约获取信息，使用默认值`);
        }
    }
    
    /**
     * 获取合约信息（供外部调用）
     * 会先确保合约信息已加载
     * @returns {Object} 合约名称、符号、精度
     */
    async getContractInfo() {
        // 确保合约信息已加载
        await this.loadContractInfo();
        
        return {
            name: this.contractName || 'Unknown',
            symbol: this.contractSymbol || 'TOKEN',
            decimals: this.contractDecimals || 18,
            address: config.contract.address
        };
    }
    
    
    /**
     * 读取操作
     */
    async getContractBalance() {
        try {
            console.log('\n 查询合约地址的 BNB 余额...');
            
            // 使用 provider 查询合约地址的 BNB 余额（不是代币！）
            // 大部分 ERC20 合约不会持有 BNB，所以通常是 0
            const balance = await this.provider.getBalance(config.contract.address);
            
            /**
             * 金额单位转换
             * 
             * 区块链上的金额通常以 wei 为单位存储（整数）
             * 显示时需要转换为 BNB（带小数）
             * 
             * ethers.formatEther()：wei → BNB
             * ethers.parseEther()：BNB → wei
             */
            console.log(`  查询成功！合约余额: ${ethers.formatEther(balance)} BNB`);
            console.log(`   原始值（wei）: ${balance.toString()}`);
            
            return balance;
        } catch (error) {
            // 简化错误提示，不显示技术细节
            throw new Error('合约不支持此查询');
        }
    }
    
    /**
     * 查询指定地址的 Token 余额
     * 查询某个地址拥有多少代币（ERC20 Token）
     */
    async getTokenBalance(address) {
        try {
            // 确保合约信息已加载
            await this.loadContractInfo();
            
            console.log(`\n 查询地址 ${address} 的 ${this.contractSymbol} 余额...`);
            
            // 调用合约的 balanceOf 函数
            const balance = await this.contract.balanceOf(address);
            
            // 根据精度格式化显示
            const formattedBalance = ethers.formatUnits(balance, this.contractDecimals);
            
            console.log(`   查询成功！`);
            console.log(`   ${this.contractSymbol} 余额: ${formattedBalance} (${balance.toString()})`);
            
            return balance;
        } catch (error) {
            console.error('   查询 Token 余额失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 获取当前钱包的地址
     */
    getMyAddress() {
        return this.wallet.address;
    }
    
    /**
     * 查询钱包的 BNB 余额
     */
    async getWalletBalance() {
        try {
            console.log('\n 查询钱包 BNB 余额...');
            
            /**
             * provider.getBalance(address)
             * 查询指定地址的原生代币余额
             */
            const balance = await this.provider.getBalance(this.wallet.address);
            
            console.log(`   查询成功！`);
            console.log(`   BNB 余额: ${ethers.formatEther(balance)} BNB`);
            console.log(`   地址: ${this.wallet.address}`);
            
            return balance;
        } catch (error) {
            console.error('   查询钱包余额失败:', error.message);
            throw error;
        }
    }
    
    
    /**
     * 写入操作
     * 【技术原理】
     * 1. 构建交易数据
     * 2. 使用私钥签名
     * 3. 发送到区块链网络
     * 4. 等待矿工打包（确认）
 
     * 【流程】
     * 1. 参数转换（BNB → wei）
     * 2. 余额检查
     * 3. 发送交易
     * 4. 等待确认
     * 5. 返回结果
     * 
     * @param {string} toAddress - 接收方地址
     * @param {string} amount - 转账金额（字符串，如 "0.001"）
     * @returns {Promise<TransactionReceipt>} 交易回执
     */
    async transfer(toAddress, amount) {
        try {
            /**
             * 修复地址 Checksum
             * 
             * 用户输入的地址可能大小写不对，ethers.js 会拒绝
             * 使用 ethers.getAddress() 自动计算正确的 checksum
             */
            let checksumAddress;
            try {
                checksumAddress = ethers.getAddress(toAddress);
            } catch (checksumError) {
                console.log('  地址 Checksum 不正确，使用全小写地址...');
                checksumAddress = toAddress.toLowerCase();
            }
            
            console.log(`\n 准备转账...`);
            console.log(`   从: ${this.wallet.address}`);
            console.log(`   到: ${checksumAddress}`);
            console.log(`   金额: ${amount}`);
            
           
            const amountInWei = ethers.parseEther(amount);
            console.log(`   金额（wei）: ${amountInWei.toString()}`);
            
            console.log('\n   检查余额...');
            
            // 查询当前 BNB 余额
            const balance = await this.provider.getBalance(this.wallet.address);
            
            /**
             * 计算需要的总费用
             * 
             * 总费用 = 转账金额 + Gas 费用
             */
            const gasLimit = ethers.parseUnits(config.transaction.gasLimit, 'wei');
            const gasPrice = ethers.parseUnits(config.transaction.gasPrice, 'gwei');
            const estimatedGasCost = gasLimit * gasPrice;
            const totalNeeded = amountInWei + estimatedGasCost;
            
            // 显示费用明细
            console.log(`   钱包余额: ${ethers.formatEther(balance)} BNB`);
            console.log(`   转账金额: ${amount} BNB`);
            console.log(`   预估 Gas: ${ethers.formatEther(estimatedGasCost)} BNB`);
            console.log(`   总共需要: ${ethers.formatEther(totalNeeded)} BNB`);
            
            // 检查余额
            if (balance < totalNeeded) {
                throw new Error(
                    `余额不足！需要 ${ethers.formatEther(totalNeeded)} BNB，` +
                    `但只有 ${ethers.formatEther(balance)} BNB`
                );
            }
            console.log('   余额充足');
            
            console.log('\n   正在发送交易...');
            
            /**
             * 调用合约的 transfer 函数
             * 
             * 这不是立即完成的，而是：
             * 1. 在本地构建交易数据
             * 2. 使用钱包私钥签名
             * 3. 通过 provider 发送到网络
             * 4. 返回 TransactionResponse（包含交易哈希）
             */
            const tx = await this.contract.transfer(checksumAddress, amountInWei, {
                gasLimit: config.transaction.gasLimit, 
        
            });
            
            // 交易已发送，但未确认
            console.log(`   交易已发送！`);
            console.log(`   交易哈希: ${tx.hash}`);
            console.log(`   查看交易: ${getExplorerUrl(tx.hash)}`);
            
            //等待确认
            console.log('\n  等待区块链确认（通常 3-15 秒）...');
            
            /**
             * tx.wait() 等待交易被打包进区块
             */
            const receipt = await tx.wait();
            
            console.log(`   交易已确认！`);
            console.log(`   区块号: ${receipt.blockNumber}`);
            console.log(`   Gas 消耗: ${receipt.gasUsed.toString()}`);
            console.log(`   状态: ${receipt.status === 1 ? '成功 ' : '失败 '}`);
            return receipt;
            
        } catch (error) {
            console.error(' 转账失败:', error.message);
            if (error.message.includes('insufficient funds')) {
                console.error(' 原因：钱包 BNB 余额不足，无法支付 Gas 费');
            } else if (error.message.includes('gas required exceeds allowance')) {
                console.error(' 原因：Gas Limit 设置太低，提高配置中的 GAS_LIMIT');
            } else if (error.message.includes('nonce')) {
                console.error(' 原因：交易 nonce 错误，可能是并发交易导致');
            }
            
            throw error; 
        }
    }

    /**
     * 区域：事件监听
     * 监听合约事件，实时响应区块链上的变化
     */
    async listenToTransferEvents() {
        console.log('\n  开始监听 Transfer 事件...');
        console.log('   （按 Ctrl+C 停止监听）');
        
        /**
         * 注册事件监听器
         */
        this.contract.on('Transfer', (from, to, value, event) => {
            console.log('\n   检测到 Transfer 事件！');
            console.log(`   从: ${from}`);
            console.log(`   到: ${to}`);
            console.log(`   金额: ${ethers.formatEther(value)} BNB`);
            console.log(`   交易哈希: ${event.log.transactionHash}`);
            console.log(`   区块号: ${event.log.blockNumber}`);
        });
        await new Promise(() => {});
    }
    
    /**
     * 查询历史事件
     */
    async queryPastEvents(fromBlock = -100, toBlock = 'latest') {
        try {
            console.log('\n🔍 查询历史 Transfer 事件...');
            
            /**
             * 处理负数区块号
             * 
             * 如果 fromBlock 是负数（如 -100），表示从当前区块往前推 100 个区块
             * 需要先获取当前区块号，再计算实际的起始区块
             */
            let actualFromBlock = fromBlock;
            if (fromBlock < 0) {
                const currentBlock = await this.provider.getBlockNumber();
                actualFromBlock = currentBlock + fromBlock;
            }
            
            console.log(`   区块范围: ${actualFromBlock} - ${toBlock}`);
            
            //创建事件过滤器
            const filter = this.contract.filters.Transfer();
            
            //查询事件
            const events = await this.contract.queryFilter(filter, actualFromBlock, toBlock);
            
            console.log(`  找到 ${events.length} 个事件`);
            
            // 遍历并显示每个事件
            events.forEach((event, index) => {
                console.log(`\n   [${index + 1}]`);
                console.log(`   从: ${event.args.from}`);
                console.log(`   到: ${event.args.to}`);
                console.log(`   金额: ${ethers.formatEther(event.args.value)} BNB`);
                console.log(`   交易哈希: ${event.transactionHash}`);
            });
            
            return events;
        } catch (error) {
            console.error(' 查询历史事件失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 工具方法
     */
    async estimateGas(toAddress, amount) {
        try {
            console.log('\n 估算 Gas 费用...');
            
           //修复地址
            let checksumAddress;
            try {
                // 直接传入地址字符串，同步计算 checksum
                checksumAddress = ethers.getAddress(toAddress.trim());
            } catch (checksumError) {
                // 如果校验失败（地址格式完全错误），向上抛出
                throw new Error(`地址格式无效: ${toAddress}，请检查是否为有效的 0x 开头地址`);
            }
            
            // 转换金额为 wei
            const amountInWei = ethers.parseEther(amount);
            
            //提前检查代币余额
            console.log('\n   检查代币余额...');
            try {
                const balance = await this.contract.balanceOf(this.wallet.address);
                console.log(`   你的代币余额: ${ethers.formatEther(balance)}`);
                console.log(`   准备转账: ${amount}`);
                
                if (balance < amountInWei) {
                    console.log('\n  余额不足，无法转账！');
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
                    console.log('   解决方案：');
                    console.log('   1. 获取一些代币后再试');
                    console.log('   2. 减少转账金额');
                    console.log('   3. 更换有余额的钱包');
                    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
                    

                    throw new Error(`余额不足：当前 ${ethers.formatEther(balance)}，需要 ${amount}`);
                }
                console.log('   余额充足');
            } catch (balanceError) {
                // 如果查询余额失败（合约可能没有 balanceOf 函数），继续尝试估算
                if (balanceError.message.includes('余额不足')) {
                    throw balanceError;
                }
                console.log('   无法查询余额，跳过余额检查');
            }
            
            //估算 Gas Limit
            const estimatedGas = await this.contract.transfer.estimateGas(checksumAddress, amountInWei);
            
            //获取当前 Gas Price
            const feeData = await this.provider.getFeeData();
            
            console.log(`   估算结果：`);
            console.log(`   预计 Gas Limit: ${estimatedGas.toString()}`);
            console.log(`   当前 Gas Price: ${ethers.formatUnits(feeData.gasPrice, 'gwei')} Gwei`);
            
            //计算总费用
            const totalCost = estimatedGas * feeData.gasPrice;
            console.log(`   预计总费用: ${ethers.formatEther(totalCost)} BNB`);
            
            return {
                estimatedGas,      // 预计 Gas 消耗量
                gasPrice: feeData.gasPrice,  // 当前 Gas 价格
                totalCost          // 预计总费用（wei）
            };
        } catch (error) {
            console.error(' Gas 估算失败:', error.message);
            throw error;
        }
    }
    
    /**
     * 断开连接，清理资源
     */
    disconnect() {
        console.log('\n 断开连接...');
        
        // 移除所有事件监听器
        if (this.contract) {
            this.contract.removeAllListeners();
        }
        
        console.log(' 已断开');
    }
}

//导出 ContractService 类
module.exports = ContractService;

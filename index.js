//导入配置模块
const { config, validateConfig } = require('./src/config');
//导入合约服务类
const ContractService = require('./src/contractService');
//导入 ethers.js 库
const { ethers } = require('ethers');


async function main() {
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║     BSC 智能合约调用项目                                  ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');
    
    //验证配置config.js里面
    validateConfig();
    
    /**
     * 创建服务实例，连接区块链
     */
    let service;
    try {
        service = new ContractService();
    } catch (error) {
        console.error('  连接失败:', error.message);
        process.exit(1);  // 退出程序，返回错误码 1
    }
    
    const command = process.argv[2];  // 获取子命令
    
    try {
        switch (command) {
            case 'read':
                // 读取
                console.log('\n 模式：读取操作（免费，不消耗 Gas）\n');
                await executeReadOperations(service);
                break;
                
            case 'transfer':
                // 转账
                console.log('\n 模式：转账操作（需要 Gas）\n');
                await executeTransfer(service);
                break;
                
            case 'estimate':
                // 估算
                console.log('\n 模式：估算 Gas 费用\n');
                await executeEstimateGas(service);
                break;
                
            case 'listen':
                // 监听
                console.log('\n 模式：监听事件\n');
                await executeListenEvents(service);
                break;
                
            case 'history':
                // 历史
                console.log('\n 模式：查询历史事件\n');
                await executeQueryHistory(service);
                break;
                
            default:
                console.log('  node index.js read      - 读取操作');
                console.log('  node index.js transfer  - 转账操作');
                console.log('  node index.js estimate  - 估算 Gas');
                console.log('  node index.js listen    - 监听事件');
                console.log('  node index.js history   - 查询历史\n');
                await executeDemo(service);
        }
    } catch (error) {
        console.error('\n  执行出错:', error.message);
        process.exit(1);
    } finally {
       //清理资源
        if (service) {
            service.disconnect();
        }
    }
}

/**
 * 读取
 * 查询区块链上的数据，不消耗 Gas
 */
async function executeReadOperations(service) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('一、读取');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // 显示合约信息（异步加载）
    const info = await service.getContractInfo();
    console.log(`   当前合约: ${info.name}`);
    console.log(`   代币符号: ${info.symbol}`);
    console.log(`   精度: ${info.decimals} 位小数`);
    console.log(`   地址: ${info.address}\n`);
    
    try {
        // 查询钱包 BNB 余额
        await service.getWalletBalance();
    } catch (error) {
        console.error('\n 查询钱包余额失败:', error.message);
    }
    
    // 查询合约余额（合约内部存储的 BNB）
    try {
        console.log('\n 尝试查询合约余额...');
        await service.getContractBalance();
    } catch (error) {
        console.log('   此合约不支持 BNB 余额查询');
    }
    
    // 查询合约自己持有的代币数量（合约地址有多少代币）
    try {
        console.log(`\n 查询合约持有的 ${info.symbol} 数量...`);
        // 查合约地址本身有多少代币（不是查钱包！）
        await service.getTokenBalance(config.contract.address);
    } catch (error) {
        console.log('\n  查询合约代币余额失败');
        console.log('   错误:', error.message);
    }
    
    // 查询钱包的 Token 余额（ERC20 代币）
    try {
        console.log('\n  查询钱包的 Token 余额...');
        // 传入自己的地址，查询自己拥有的代币数量
        await service.getTokenBalance(service.getMyAddress());
    } catch (error) {
        console.log('\n  合约可能没有 balanceOf() 函数，请检查 ABI');
        console.log('   错误:', error.message);
    }
}

/**
 * 转账
 * 执行真实的转账操作，会消耗 Gas（真实 BNB），且交易不可逆
 */
async function executeTransfer(service) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('二、转账');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // 显示合约信息（异步加载）
    const info = await service.getContractInfo();
    console.log(`   转账代币: ${info.name}`);
    console.log(`   代币符号: ${info.symbol}`);
    console.log(`   精度: ${info.decimals} 位小数`);
    console.log(`   合约地址: ${info.address}\n`);
    
    
    // 从命令行参数获取接收方地址
    const toAddress = process.argv[3];
    
    // 从命令行参数获取转账金额，如果没有提供则使用默认值 0.001
    const amountStr = process.argv[4] || '0.001';
    
    
    // 检查是否提供了地址
    if (!toAddress) {
        console.log('   缺少接收方地址\n');
        console.log('   node index.js transfer <接收方地址> [金额]\n');
        console.log('    请确保地址正确，转错地址资产将无法找回！');
        return;
    }
    
    // 检查地址格式：必须以 0x 开头，共 42 个字符
    if (!toAddress.startsWith('0x') || toAddress.length !== 42) {
        console.log('   地址格式错误！');
        console.log('   BSC 地址应以 0x 开头，共 42 个字符');
        console.log(`   你的输入: ${toAddress} (${toAddress.length} 个字符)`);
        return;
    }
    
    // 使用 ethers.js 进行更严格的地址校验（包含 Checksum 验证）
    // Checksum 用于检测地址是否有拼写错误
    try {
        const checksumAddress = ethers.getAddress(toAddress);
        console.log(`   地址校验通过: ${checksumAddress}`);
    } catch (error) {
        console.log('   地址格式无效（Checksum 校验失败）');
        console.log('   请检查地址是否有误');
        return;
    }
    
    
    // 将字符串转换为浮点数
    const amount = parseFloat(amountStr);
    
    // 检查是否是有效数字
    if (isNaN(amount) || amount <= 0) {
        console.log('   转账金额无效');
        console.log(`   你的输入: ${amountStr}`);
        console.log('   金额必须是正数，例如: 0.001, 0.1, 1.5');
        return;
    }
    
    // 大额转账警告
    if (amount > 10) {
        console.log('   警告：转账金额超过 10 BNB');
        console.log(`   你的输入: ${amount} BNB`);
        console.log('   请确认这是你的真实意图！\n');
    }
    
    
    // BSC 主网的 Chain ID 是 56，测试网是 97
    const isMainnet = config.network.chainId === 56;
    const isTestnet = config.network.chainId === 97;
    
    // 检查配置是否合法
    if (!isMainnet && !isTestnet) {
        console.log('   警告：未知的网络环境');
        console.log(`   当前 Chain ID: ${config.network.chainId}`);
        console.log('   请检查 .env 文件中的 CHAIN_ID 配置');
        return;
    }
    
    // 根据网络显示不同的名称
    const networkName = isMainnet ? ' BSC 主网（真实资产！）' : ' BSC 测试网';
    
    
    console.log('\n  转账确认信息：');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`   代币合约: ${info.name} (${info.symbol})`);
    console.log(`   网络类型: ${networkName}`);
    console.log(`   链 ID:    ${config.network.chainId}`);
    console.log(`   RPC 节点: ${config.network.rpcUrl}`);
    console.log(`   发送方:   ${service.getMyAddress()}`);
    console.log(`   接收方:   ${toAddress}`);
    console.log(`   转账金额: ${amount} ${info.symbol}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    
    if (isMainnet) {
        // 主网真实资产
        console.log('主网真实资产转账即将开始！！！！！！！！！！！！');
 
        
        // 15 秒倒计时，给用户时间按 Ctrl+C 取消
        console.log('  15 秒后开始执行，按 Ctrl+C 取消...');
        for (let i = 15; i > 0; i--) {
            // \r 是回车符，让输出在同一行刷新
            process.stdout.write(`   倒计时: ${i} 秒...    \r`);
            // 等待 1 秒
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        console.log('\n');
    } else {
        console.log('  这是在测试网');
        console.log('  5 秒后开始执行，按 Ctrl+C 取消...');
        for (let i = 5; i > 0; i--) {
            process.stdout.write(`   倒计时: ${i} 秒...    \r`);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
        console.log('\n');
    }
    
    
    let receipt;  // 用于存储交易回执
    
    try {
        console.log('   正在执行转账...\n');
        
        /**
         * 调用服务层的 transfer 方法执行转账
         * 
         * transfer 方法内部会：
         * 1. 检查余额是否充足
         * 2. 将金额从 BNB 转换为 wei（1 BNB = 10^18 wei）
         * 3. 构建交易数据
         * 4. 使用私钥签名交易
         * 5. 发送到区块链网络
         * 6. 等待交易被打包确认
         */
        receipt = await service.transfer(toAddress, amountStr);//关键转账调用服务
        
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('   转账成功！');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`   交易哈希:   ${receipt.hash}`);        // 交易的唯一标识
        console.log(`   区块号:     ${receipt.blockNumber}`);  // 交易被打包进的区块
        console.log(`   Gas 消耗:   ${receipt.gasUsed.toString()}`);  // 实际消耗的 Gas
        console.log(`   发送方:     ${receipt.from}`);        // 发送方地址
        console.log(`   接收方:     ${receipt.to}`);          // 接收方地址（合约地址）
        console.log(`   交易状态:   ${receipt.status === 1 ? '成功 ' : '失败 '}`);
        
        // 生成区块浏览器链接，方便用户查看详情
        const explorerBaseUrl = isMainnet 
            ? 'https://bscscan.com' 
            : 'https://testnet.bscscan.com';
        const explorerUrl = `${explorerBaseUrl}/tx/${receipt.hash}`;
        
        console.log(`   查看详情:   ${explorerUrl}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        // 查询转账后的余额
        try {
            const balance = await service.getWalletBalance();
            console.log(`   - 转账后余额: ${ethers.formatEther(balance)} BNB`);
        } catch (e) {
            console.error('  查询余额时出错:', e.message);
        }
        
    } catch (error) {
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('   转账失败！');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`   错误信息: ${error.message}\n`);
        
        /**
         * 根据错误消息内容判断失败原因，给出具体建议
         * 
         * 区块链常见的错误类型：
         * 1. insufficient funds - 余额不足
         * 2. gas required exceeds - Gas 设置过低
         * 3. nonce - 交易序号冲突（并发交易）
         * 4. revert - 合约执行失败
         */
        if (error.message.includes('insufficient funds')) {
            console.log('   失败原因：钱包 BNB 余额不足');
            console.log('   解决方案：');
            if (isTestnet) {
                console.log(`   - 这是测试网。`);
            } else {
                console.log(`   - 这是主网，请向你的地址充值 BNB：${service.getMyAddress()}`);
            }
        } else {
            console.log('   请检查：');
            console.log('   - 私钥是否正确（有权限发送交易）');
            console.log('   - 合约地址是否正确');
            console.log('   - ABI 文件是否与合约匹配');
            console.log('   - 接收方地址是否有效');
        }
        
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        throw error; 
    }
}

/**
 * 估算 Gas 费用
 * 
 * 估算成功的话，也不会成交，最终成交只有transfer才会消耗gas费
 * 估算失败的话，会提示报错。
 * @param {ContractService} service - 合约服务实例
 */
async function executeEstimateGas(service) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('三、Gas 费用估算');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // 显示合约信息（异步加载）
    const info = await service.getContractInfo();
    console.log(`   估算代币: ${info.name}`);
    console.log(`   代币符号: ${info.symbol}`);
    console.log(`   精度: ${info.decimals} 位小数`);
    console.log(`   合约地址: ${info.address}\n`);
    
    // 获取参数
    const toAddress = process.argv[3];
    const amountStr = process.argv[4] || '0.001';
    
    // 检查是否提供了地址
    if (!toAddress) {
        console.log('   缺少接收方地址\n');
        return;
    }
    
    console.log('   估算参数：');
    console.log(`   接收方: ${toAddress}`);
    console.log(`   金额:   ${amountStr} ${info.symbol}\n`);
    
    try {
        // 调用服务层的估算方法
        const estimate = await service.estimateGas(toAddress, amountStr);
        
        // 显示估算结果
        console.log('\n   估算完成！');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`   预计 Gas Limit:  ${estimate.estimatedGas.toString()}`);
        console.log(`   当前 Gas Price:  ${ethers.formatUnits(estimate.gasPrice, 'gwei')} Gwei`);
        console.log(`   预计总费用:      ${ethers.formatEther(estimate.totalCost)} BNB`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
        
        // 检查余额是否充足
        try {
            const balance = await service.getWalletBalance();
            const balanceBNB = parseFloat(ethers.formatEther(balance));
            const costBNB = parseFloat(ethers.formatEther(estimate.totalCost));
            
            if (balanceBNB < costBNB) {
                console.log('    余额不足！');
                console.log(`   当前余额: ${balanceBNB} BNB`);
                console.log(`   所需费用: ${costBNB} BNB`);
                console.log(`   差额:     ${(costBNB - balanceBNB).toFixed(6)} BNB\n`);
            } else {
                console.log('    余额充足');
                console.log(`   当前余额: ${balanceBNB} BNB`);
                console.log(`   转账后剩余: ${(balanceBNB - costBNB - parseFloat(amountStr)).toFixed(6)} BNB\n`);
            }
        } catch (e) {
            console.error('  查询余额时出错:', e.message);
        }
        
        // Gas Limit 是上限，实际消耗可能更少
        //实际费用 = 实际 Gas 消耗 × Gas Price
    } catch (error) {
        console.log('\n   估算失败:', error.message);
        console.log('\n   可能原因：');
        console.log('   - 合约 ABI 与实际合约不匹配');
        console.log('   - 合约地址错误');
        console.log('   - 调用的函数需要特定前置条件');
        console.log('   - 网络连接问题');
        throw error;
    }
}

/**
 * 监听合约事件
 * 
 * 主要监听转账    MQ队列
 * @param {ContractService} service - 合约服务实例
 */
async function executeListenEvents(service) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('四、监听合约');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    console.log('    网络信息：');
    console.log(`   网络: ${config.network.name}`);
    console.log(`   合约: ${config.contract.address}`);
    console.log(`   监听事件: Transfer\n`);
    
    // 设置退出处理程序，确保按 Ctrl+C 退出
    setupExitHandler(service);
    
    try {
        // 开始监听事件（这是一个阻塞操作，会一直运行直到出错或手动停止）
        await service.listenToTransferEvents();
    } catch (error) {
        console.log('\n   监听出错:', error.message);
        console.log('\n   可能原因：');
        console.log('   - 合约 ABI 中没有 Transfer 事件定义');
        console.log('   - 网络连接中断');
        console.log('   - WebSocket 连接问题');
        throw error;
    }
}

/**
 * 查询历史
 * 其实就是查询已经交易过的历史数据
 * @param {ContractService} service - 合约服务实例
 */
async function executeQueryHistory(service) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('五、查询历史');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    // 获取查询参数，默认查询最近 1000 个区块
    const blocksArg = process.argv[3] || '-1000';
    const blocks = parseInt(blocksArg);
    
    console.log('   查询参数：');
    console.log(`   区块范围: ${blocksArg}`);
    
    // 检查参数是否合法
    //node index.js history -100    查询最近 100 个区块
    //node index.js history 0       从创世区块开始查询
    if (isNaN(blocks)) {
        console.log('\n   参数错误：区块数必须是整数');
        return;
    }
    
    // 范围过大警告（部分 RPC 节点有限制）
    if (Math.abs(blocks) > 50000) {
        console.log('\n   警告：查询范围过大（>' + Math.abs(blocks) + ' 区块）');
        console.log('   可能导致：');
        console.log('   - 查询时间很长');
        console.log('   - RPC 节点拒绝请求');
        console.log('   建议缩小范围，分批查询\n');
    }
    
    console.log(`   实际区块数: ${Math.abs(blocks)}\n`);
    
    try {
        // 执行查询
        const events = await service.queryPastEvents(blocks);
        
        console.log('\n   查询完成！');
        console.log(`   共找到 ${events.length} 个事件`);
        
        if (events.length === 0) {
            console.log('\n   未找到事件，可能原因：');
            console.log('   - 该区块范围内没有 Transfer 事件');
            console.log('   - 合约是新部署的，还没有交易');
            console.log('   - ABI 中的事件定义与实际合约不匹配');
        }
        
    } catch (error) {
        console.log('\n   查询失败:', error.message);
        
        if (error.message.includes('timeout') || error.message.includes('limit exceeded')) {
            console.log('   - 缩小查询范围（如使用 -100 代替 -10000）');
            console.log('   - 更换 RPC 节点');
        }
        
        throw error;
    }
}

/**
 * 辅助函数
 * 
 * 捕获系统退出信号（如用户按 Ctrl+C），确保程序退出并清理资源
 * @param {ContractService} service - 合约服务实例
 */
function setupExitHandler(service) {
    // SIGINT：用户按 Ctrl+C 时触发
    process.on('SIGINT', () => {
        console.log('\n\n   接收到退出信号，正在清理资源...');
        if (service) {
            service.disconnect();
        }
        console.log('   已安全退出\n');
        process.exit(0); 
    });
    
    // SIGTERM：系统终止进程时触发（如 kill 命令）
    process.on('SIGTERM', () => {
        console.log('\n\n   接收到终止信号，正在清理资源...');
        if (service) {
            service.disconnect();
        }
        console.log('   已安全退出\n');
        process.exit(0);
    });
}


main().catch((error) => {
    console.error('\n   程序异常:', error);
    process.exit(1); 
});

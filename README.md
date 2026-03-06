# BSC 智能合约调用项目

# 学习步骤，快速学习入门
---

## 📋 目录

1. [项目介绍](#项目介绍)
2. [前置知识](#前置知识)
3. [环境准备](#环境准备)
4. [项目结构](#项目结构)
5. [配置说明](#配置说明)
6. [快速开始](#快速开始)
7. [核心概念讲解](#核心概念讲解)
8. [常见问题](#常见问题)
9. [安全提示](#安全提示)

---

## 项目介绍

这是一个使用 JavaScript/Node.js 调用 **BSC（Binance Smart Chain，币安智能链）**智能合约的入门项目。

### 什么是 BSC？

- **BSC** 是币安推出的智能合约平台，兼容以太坊
- 使用 **BNB** 作为原生代币（类似 ETH）
- 交易速度快、手续费低（相比以太坊主网）
- 支持 Solidity 编写的智能合约

### 类比 Java 开发者理解

| 传统开发 | 区块链开发 |
|---------|-----------|
| 数据库（MySQL） | 区块链（分布式账本） |
| REST API | 智能合约函数调用 |
| HTTP 请求 | 交易（Transaction） |
| API Key | 私钥（Private Key） |
| 服务器资源（CPU/内存） | Gas（燃料） |

---

## 前置知识

### 你需要了解的基础概念

#### 1. 区块链基础
- **区块（Block）**：打包的一批交易记录
- **链（Chain）**：按时间顺序链接的区块
- **去中心化**：没有单一控制方，数据全网共识

#### 2. 钱包与地址
- **地址（Address）**：类似于银行账号，以 `0x` 开头的 42 位字符串
- **私钥（Private Key）**：类似于银行卡密码，绝对不能泄露
- **助记词（Mnemonic）**：私钥的人类可读形式

#### 3. Gas（燃料）
- 执行操作需要消耗 **Gas**
- **Gas Price**：每单位 Gas 的价格（单位：Gwei）
- **Gas Limit**：操作消耗的 Gas 上限
- **总费用 = Gas Used × Gas Price**

#### 4. 智能合约
- 部署在区块链上的程序代码
- 一旦部署就不可更改
- 通过 **ABI（Application Binary Interface）** 与合约交互

---

## 环境准备

### 1. 安装 Node.js

```bash
# 检查是否已安装
node -v
npm -v

# 建议版本：Node.js 18+ 和 npm 9+
```

如果未安装，请访问：https://nodejs.org/

### 2. 安装梯子（VPN）

由于 BSC 节点在国外，需要梯子才能连接。

### 3. 准备钱包

推荐使用 **MetaMask**：

1. 访问 https://metamask.io/ 安装浏览器插件
2. 创建钱包并备份助记词
3. 添加 BSC 测试网：
   - 网络名称：BSC Testnet
   - RPC URL：https://data-seed-prebsc-1-s1.binance.org:8545
   - 链 ID：97
   - 货币符号：tBNB
   - 区块浏览器：https://testnet.bscscan.com

### 4. 获取测试币

访问 BSC 测试网水龙头领取免费测试 BNB：
- 网址：https://testnet.bnbchain.org/faucet-smart
- 输入你的钱包地址，领取 0.5 tBNB

---

## 项目结构

```
DemoJsPorject/
├── .env                  # 环境变量（包含私钥，不要提交到 Git）
├── .env.example          # 环境变量示例（可提交）
├── .gitignore           # Git 忽略文件
├── package.json         # 项目配置（类似 pom.xml）
├── README.md            # 本文件
├── index.js             # 入口文件（main 方法）
└── src/
    ├── config.js        # 配置管理（类似 application.yml）
    ├── contractService.js  # 合约服务（核心逻辑）
    └── abis/
        └── sampleABI.json  # 合约 ABI 示例
```

---

## 配置说明

### 第一步：复制环境变量文件

```bash
# Windows
 copy .env.example .env

# Mac/Linux
 cp .env.example .env
```

### 第二步：编辑 .env 文件

打开 `.env` 文件，填写以下信息：

```env
# 1. RPC 节点地址（默认使用测试网）
BSC_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545

# 2. 链 ID（测试网=97，主网=56）
CHAIN_ID=97

# 3. 你的钱包私钥（⚠️ 极其重要！）
# 格式：0x 开头，共 66 个字符
PRIVATE_KEY=0x1234567890abcdef...

# 4. 要调用的合约地址
CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890

# 5. Gas 配置（可保持默认）
GAS_PRICE=5
GAS_LIMIT=300000
```

### 如何获取私钥？

**MetaMask 获取私钥步骤：**

1. 点击 MetaMask 插件
2. 点击右上角的头像 → 账户详情
3. 点击「导出私钥」
4. 输入密码，复制私钥
5. **⚠️ 警告**：私钥 = 资产控制权，绝对不要分享给任何人！

### 如何获取合约 ABI？

**从 BscScan 获取：**

1. 访问 https://testnet.bscscan.com（测试网）或 https://bscscan.com（主网）
2. 搜索合约地址
3. 点击「Contract」标签
4. 点击「ABI」下方的复制按钮
5. 粘贴到 `src/abis/sampleABI.json` 文件中（替换原有内容）

---

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 验证配置

```bash
# 先运行读取测试，确保配置正确
node index.js read
```

如果看到「✅ 配置验证通过」和余额信息，说明配置成功！

### 3. 常用命令

```bash
# 读取操作（查看余额等，免费）
node index.js read

# 估算 Gas 费用
node index.js estimate

# 执行转账（需要 Gas）
node index.js transfer 0x接收方地址 0.001

# 监听合约事件
node index.js listen

# 查询历史事件
node index.js history -100

# 完整演示
node index.js
```

---

## 核心概念讲解

### 1. Ethers.js 核心组件

```javascript
// 1. Provider（提供者）- 只读连接
// 类比 Java：就像是数据库连接池
const provider = new ethers.JsonRpcProvider(rpcUrl);

// 2. Wallet（钱包）- 可以签名交易
// 类比 Java：就像是包含私钥的证书
const wallet = new ethers.Wallet(privateKey, provider);

// 3. Contract（合约）- 调用智能合约
// 类比 Java：就像是 FeignClient 代理对象
const contract = new ethers.Contract(address, abi, wallet);
```

### 2. 函数类型

#### View/Pure 函数（只读，免费）
```javascript
// 不消耗 Gas，就像 HTTP GET
const balance = await contract.balanceOf(address);
```

#### 状态改变函数（写入，需要 Gas）
```javascript
// 消耗 Gas，就像 HTTP POST
const tx = await contract.transfer(to, amount);
await tx.wait(); // 等待确认
```

### 3. 单位转换

```javascript
// 1 BNB = 10^18 wei（类似 1 元 = 100 分）

// Ether → Wei（小数转整数）
const wei = ethers.parseEther("1.5");  // 1500000000000000000n

// Wei → Ether（整数转小数）
const ether = ethers.formatEther("1500000000000000000");  // "1.5"

// Gwei 转换
const gwei = ethers.parseUnits("5", "gwei");
```

### 4. 交易生命周期

```
1. 构造交易数据
2. 签名交易（使用私钥）
3. 发送到区块链网络
4. 等待矿工打包（通常 3-15 秒）
5. 获得交易回执（Receipt）
```

---

## 常见问题

### Q1: 连接超时怎么办？

**A**: 
- 检查梯子是否开启
- 更换 RPC 节点：https://www.bnbchain.org/en/rpc
- 尝试其他测试网节点：
  - https://data-seed-prebsc-1-s1.binance.org:8545
  - https://data-seed-prebsc-2-s1.binance.org:8545

### Q2: 提示 "insufficient funds"？

**A**: 
- 钱包 BNB 余额不足，需要 Gas 费
- 去水龙头领取测试币：https://testnet.bnbchain.org/faucet-smart

### Q3: 私钥格式错误？

**A**: 
- 必须以 `0x` 开头
- 总共 66 个字符（0x + 64位）
- 只能包含 0-9 和 a-f（十六进制）

### Q4: 合约调用失败？

**A**: 
- 检查 ABI 是否正确
- 检查合约地址是否正确
- 检查调用参数类型是否匹配
- 查看错误信息中的 revert reason

### Q5: 如何切换到主网？

**A**: 
```env
BSC_RPC_URL=https://bsc-dataseed.binance.org
CHAIN_ID=56
```
**⚠️ 警告**：主网使用真实 BNB，请确保你知道自己在做什么！

---

## 安全提示

### ⚠️ 绝对不要做

1. **不要将私钥提交到 Git**
   - 使用 `.gitignore` 忽略 `.env` 文件
   - 定期轮换私钥

2. **不要将私钥发送给任何人**
   - 没有客服会向你索要私钥
   - 任何索要私钥的都是骗子

3. **不要在不安全的网络环境操作**
   - 避免使用公共 WiFi
   - 使用硬件钱包（如 Ledger）更安全

### ✅ 建议做法

1. **仅使用测试网练习**
   - 熟练后再切换到主网
   - 主网操作前多次检查地址

2. **小额测试**
   - 第一次转账使用极小金额
   - 确认成功后再进行大额操作

3. **备份助记词**
   - 手写在纸上，存放在安全位置
   - 不要截图或保存在电脑上

---

## 进阶学习

### 推荐阅读

1. **Ethers.js 官方文档**：https://docs.ethers.io/
2. **BSC 开发者文档**：https://docs.bnbchain.org/
3. **Solidity 基础**：https://soliditylang.org/
4. **Web3.js 对比**：https://web3js.readthedocs.io/

### 推荐工具

1. **区块浏览器**：https://bscscan.com
2. **Gas 追踪**：https://bscscan.com/gastracker
3. **合约验证**：https://testnet.bscscan.com/verifyContract

---

## 总结

恭喜你完成了 BSC 智能合约调用的入门学习！

### 下一步建议

1. ✅ 在测试网上完成一次转账
2. ✅ 尝试监听合约事件
3. ✅ 学习 Solidity，理解合约内部逻辑
4. ✅ 尝试与 DeFi 协议（如 PancakeSwap）交互
5. ✅ 了解事件订阅和 WebSocket 连接

---

**有问题？**

欢迎在项目中提问，或者查阅 [BSC 官方文档](https://docs.bnbchain.org/)。

**祝学习愉快！🚀**

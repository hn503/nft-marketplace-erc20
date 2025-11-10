const hre = require('hardhat')
const dotenv = require('dotenv')
const fs = require('fs')

function replaceEnvContractAddresses (marketplaceAddress, nftAddress, networkName) {
  const envFileName = '.env.local'
  const envFile = fs.readFileSync(envFileName, 'utf-8')
  const env = dotenv.parse(envFile)
  env[`MARKETPLACE_CONTRACT_ADDRESS_${networkName}`] = marketplaceAddress
  env[`NFT_CONTRACT_ADDRESS_${networkName}`] = nftAddress
  const newEnv = Object.entries(env).reduce((env, [key, value]) => {
    return `${env}${key}=${value}\n`
  }, '')
  fs.writeFileSync(envFileName, newEnv)
}

async function main () {
  process.env.IS_RUNNING = true

  const [deployer] = await hre.ethers.getSigners()
  console.log('Deploying contracts with:', deployer.address)

  // 🔹 1. Deploy token ERC20 để test fee (nếu bạn đã có sẵn token thật thì bỏ qua)
  const FeeToken = await hre.ethers.getContractFactory('MyERC20Token') // hoặc tên token ERC20 của bạn
  const feeToken = await FeeToken.deploy()
  await feeToken.deployed()
  console.log('Fee Token deployed to:', feeToken.address)

  // 🔹 2. Đặt mức listing fee
  const listingFeeAmount = hre.ethers.utils.parseUnits('10', 18) // ví dụ 10 token

  // 🔹 3. Deploy marketplace với 2 tham số constructor
  const Marketplace = await hre.ethers.getContractFactory('Marketplace')
  const marketplace = await Marketplace.deploy(feeToken.address, listingFeeAmount)
  await marketplace.deployed()
  console.log('Marketplace deployed to:', marketplace.address)

  // 🔹 4. Deploy NFT contract
  const NFT = await hre.ethers.getContractFactory('NFT')
  const nft = await NFT.deploy(marketplace.address)
  await nft.deployed()
  console.log('NFT deployed to:', nft.address)

  replaceEnvContractAddresses(marketplace.address, nft.address, hre.network.name.toUpperCase())
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error)
    process.exit(1)
  })

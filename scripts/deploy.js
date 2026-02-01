const hre = require("hardhat");

async function main() {
  const [owner] = await hre.ethers.getSigners();

  // Deploy Marketplace
  const Marketplace = await hre.ethers.getContractFactory("Marketplace");
  const marketplace = await Marketplace.deploy();
  await marketplace.waitForDeployment();
  const mAddr = await marketplace.getAddress();

  // Deploy Mock NFT
  const MockNFT = await hre.ethers.getContractFactory("MockNFT");
  const nft = await MockNFT.deploy();
  await nft.waitForDeployment();
  const nAddr = await nft.getAddress();

  console.log(`Marketplace: ${mAddr}`);
  console.log(`NFT: ${nAddr}`);

  // Set Platform Fee to 2.5%
  await marketplace.setFeePercentage(250);

  // Mint 3 NFTs and seed listings
  for (let i = 1; i <= 3; i++) {
    await nft.mint(`https://token-uri.com/${i}`);
    await nft.approve(mAddr, i);
  }

  // Listing 1: Fixed Price
  await marketplace.listFixedPriceItem(nAddr, 1, hre.ethers.parseEther("0.1"));
  
  // Listing 2: Auction
  await marketplace.startAuction(nAddr, 2, hre.ethers.parseEther("0.05"), 3600);

  console.log("Seeding complete! 1 Fixed Listing, 1 Auction created.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
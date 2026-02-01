import { useEffect, useState } from "react";
import { ethers } from "ethers";
import Head from "next/head";

// Pulling from process.env to ensure Docker compatibility
const MARKETPLACE_ADDRESS = process.env.NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS || "0x4ed7c70F96B99c776995fB64377f0d4aB3B0e1C1";
const NFT_ADDRESS = process.env.NEXT_PUBLIC_NFT_ADDRESS || "0x322813Fd9A801c5507c9de605d63CEA4f2CE6c44";

export default function Home() {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<string>("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadData();

    if (typeof window !== "undefined" && (window as any).ethereum) {
      (window as any).ethereum.on("accountsChanged", (accounts: string[]) => {
        setAccount(accounts[0] || "");
      });
    }
  }, [account]);

  const getContract = async (withSigner = false) => {
    if (typeof window === "undefined" || !(window as any).ethereum) return null;
    try {
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const abi = [
        "function listings(address, uint256) view returns (address seller, uint256 price)",
        "function auctions(address, uint256) view returns (address seller, uint256 startingPrice, uint256 highestBid, address highestBidder, uint256 endTime)",
        "function buyFixedPriceItem(address nftAddress, uint256 tokenId) payable",
        "function placeBid(address nftAddress, uint256 tokenId) payable"
      ];

      if (withSigner) {
        const signer = await provider.getSigner();
        return new ethers.Contract(MARKETPLACE_ADDRESS, abi, signer);
      }
      return new ethers.Contract(MARKETPLACE_ADDRESS, abi, provider);
    } catch (e) {
      return null;
    }
  };

  const connectWallet = async () => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      try {
        const accounts = await (window as any).ethereum.request({ method: "eth_requestAccounts" });
        setAccount(accounts[0]);
      } catch (err) {
        console.error("Connection failed", err);
      }
    }
  };

  const loadData = async () => {
    setLoading(true);
    const marketplace = await getContract();
    if (!marketplace) {
      setLoading(false);
      return;
    }

    try {
      const items = [];
      for (let i = 1; i <= 3; i++) { // Scanning IDs 1, 2, 3 as seen in your screenshot
        try {
          const list = await marketplace.listings(NFT_ADDRESS, i);
          if (list.seller !== ethers.ZeroAddress) {
            items.push({
              id: i,
              type: "Fixed Price Sale",
              seller: list.seller,
              price: ethers.formatEther(list.price)
            });
          }
        } catch (e) {}

        try {
          const auc = await marketplace.auctions(NFT_ADDRESS, i);
          if (auc.seller !== ethers.ZeroAddress) {
            const currentPrice = BigInt(auc.highestBid) > BigInt(0) ? auc.highestBid : auc.startingPrice;
            items.push({
              id: i,
              type: "Live Auction",
              seller: auc.seller,
              price: ethers.formatEther(currentPrice),
              endTime: new Date(Number(auc.endTime) * 1000).toLocaleString()
            });
          }
        } catch (e) {}
      }
      setListings(items);
    } catch (err) {
      console.error("Load error", err);
    }
    setLoading(false);
  };

  const handleAction = async (item: any) => {
    if (!account) return alert("Please connect your wallet first!");
    const marketplace = await getContract(true);
    if (!marketplace) return;

    try {
      if (item.type === "Fixed Price Sale") {
        const tx = await marketplace.buyFixedPriceItem(NFT_ADDRESS, item.id, { 
          value: ethers.parseEther(item.price) 
        });
        await tx.wait();
        alert("Purchase successful!");
      } else {
        const bidAmount = prompt(`Current price is ${item.price} ETH. Enter your bid:`);
        if (!bidAmount) return;
        const tx = await marketplace.placeBid(NFT_ADDRESS, item.id, { 
          value: ethers.parseEther(bidAmount) 
        });
        await tx.wait();
        alert("Bid placed!");
      }
      loadData();
    } catch (err: any) {
      alert("Error: " + (err.reason || err.message));
    }
  };

  if (!mounted) return null;

  return (
    <div className="container">
      <Head><title>Neo-Market NFT</title></Head>
      <style jsx global>{`
        body { background-color: #050505; color: white; margin: 0; font-family: sans-serif; }
        .container { min-height: 100vh; padding: 40px; max-width: 1200px; margin: 0 auto; }
        nav { display: flex; justify-content: space-between; align-items: center; padding: 20px; background: #111; border-radius: 20px; margin-bottom: 50px; border: 1px solid #333; }
        .logo { color: #3b82f6; font-weight: 900; font-size: 24px; }
        .btn { background: white; color: black; padding: 10px 24px; border-radius: 12px; font-weight: bold; cursor: pointer; border: none; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 30px; }
        .card { background: #111; padding: 30px; border-radius: 30px; border: 1px solid #222; }
        .price { font-size: 32px; font-weight: 900; margin: 20px 0; color: #fff; }
        .buy-btn { background: #2563eb; color: white; width: 100%; padding: 14px; border-radius: 16px; font-weight: bold; border: none; cursor: pointer; }
        .badge { color: #60a5fa; font-size: 12px; font-weight: 800; text-transform: uppercase; }
      `}</style>

      <nav>
        <div className="logo">NEO-MARKET</div>
        <button onClick={connectWallet} className="btn">
          {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Connect Wallet"}
        </button>
      </nav>

      <main>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: '48px', margin: 0 }}>Marketplace</h2>
          <button onClick={loadData} className="btn" style={{ background: '#222', color: '#fff' }}>Refresh</button>
        </div>

        {loading ? (
          <p>Scanning Chain for listings...</p>
        ) : listings.length > 0 ? (
          <div className="grid">
            {listings.map((item, idx) => (
              <div key={idx} className="card">
                <div className="badge">{item.type}</div>
                <h3>Genesis NFT #{item.id}</h3>
                <div className="price">{item.price} ETH</div>
                {item.endTime && <p style={{ color: '#888' }}>Ends: {item.endTime}</p>}
                <button onClick={() => handleAction(item)} className="buy-btn">
                  {item.type === "Live Auction" ? "Place Bid" : "Buy Now"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '100px', border: '2px dashed #333', borderRadius: '40px' }}>
            <p>No active listings found.</p>
            <button onClick={loadData} className="btn">Retry Scan</button>
          </div>
        )}
      </main>
    </div>
  );
}
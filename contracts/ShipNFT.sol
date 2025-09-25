// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ShipNFT is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    constructor() ERC721("AstroMinerShip", "SHIP") ERC721URIStorage() Ownable(msg.sender) {
        _nextTokenId = 1; // Start token IDs from 1
    }

    function mintShip(
        address to,
        string memory tokenURI
    ) external onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);
        return tokenId;
    }

    function safeTransferWithFee(
        address from,
        address to,
        uint256 tokenId
    ) external payable {
        require(msg.sender == to, "Only buyer can call this");
        require(ownerOf(tokenId) == from, "Not owner");
        require(msg.value > 0, "Must send ETH");

        // 2.5% fee
        uint256 fee = (msg.value * 25) / 1000;
        uint256 sellerAmount = msg.value - fee;

        // Send fee to contract owner (the game treasury)
        payable(owner()).transfer(fee);
        // Send rest to seller
        payable(from).transfer(sellerAmount);

        _safeTransfer(from, to, tokenId, "");
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/token/ERC721/ERC721.sol";
import "@openzeppelin/utils/Base64.sol";
import "@openzeppelin/utils/Strings.sol";

contract ProofCred is ERC721 {
    using Strings for uint256;

    error NotEscrow();
    error Soulbound();

    address public escrow;
    uint256 public tokenCounter;

    struct CredMetadata {
        uint256 milestoneId;
        address funder;
        bytes32 specHash;
        uint256 timestamp;
        string ecosystemTag;
    }

    mapping(uint256 => CredMetadata) public credData;
    mapping(address => uint256[]) private _ownedTokens;

    event EscrowSet(address indexed escrow);

    constructor() ERC721("ProofCred", "PCRED") {}

    modifier onlyEscrow() {
        if (msg.sender != escrow) revert NotEscrow();
        _;
    }

    function setEscrow(address _escrow) external {
        if (escrow != address(0)) revert NotEscrow();
        escrow = _escrow;
        emit EscrowSet(_escrow);
    }

    function mint(
        address builder,
        uint256 milestoneId,
        address funder,
        bytes32 specHash,
        string calldata ecosystemTag
    ) external onlyEscrow returns (uint256 tokenId) {
        tokenId = tokenCounter++;
        credData[tokenId] = CredMetadata({
            milestoneId: milestoneId,
            funder: funder,
            specHash: specHash,
            timestamp: block.timestamp,
            ecosystemTag: ecosystemTag
        });
        _ownedTokens[builder].push(tokenId);
        _safeMint(builder, tokenId);
    }

    function credsOf(address builder) external view returns (uint256[] memory) {
        return _ownedTokens[builder];
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        CredMetadata memory m = credData[tokenId];

        string memory svg = string(abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">',
            '<rect width="400" height="400" fill="#0a0a0a"/>',
            '<rect x="20" y="20" width="360" height="360" rx="12" fill="#111" stroke="#10b981" stroke-width="1"/>',
            '<text x="40" y="70" font-family="monospace" font-size="11" fill="#6b7280">PROOFLAYER CREDENTIAL</text>',
            '<text x="40" y="110" font-family="monospace" font-size="22" fill="#10b981">', m.ecosystemTag, '</text>',
            '<text x="40" y="155" font-family="monospace" font-size="11" fill="#6b7280">MILESTONE</text>',
            '<text x="40" y="178" font-family="monospace" font-size="16" fill="#f9fafb">#', m.milestoneId.toString(), '</text>',
            '<text x="40" y="230" font-family="monospace" font-size="11" fill="#6b7280">FUNDER</text>',
            '<text x="40" y="253" font-family="monospace" font-size="11" fill="#f9fafb">', _addrStr(m.funder), '</text>',
            '<text x="40" y="305" font-family="monospace" font-size="11" fill="#6b7280">VERIFIED</text>',
            '<text x="40" y="328" font-family="monospace" font-size="11" fill="#f9fafb">', m.timestamp.toString(), '</text>',
            '<circle cx="360" cy="360" r="8" fill="#10b981"/>',
            '</svg>'
        ));

        string memory json = string(abi.encodePacked(
            '{"name":"ProofCred #', tokenId.toString(),
            '","description":"On-chain proof of verified milestone completion.",',
            '"image":"data:image/svg+xml;base64,', Base64.encode(bytes(svg)), '",',
            '"attributes":[',
                '{"trait_type":"Milestone","value":"', m.milestoneId.toString(), '"},',
                '{"trait_type":"Ecosystem","value":"', m.ecosystemTag, '"},',
                '{"trait_type":"Funder","value":"', _addrStr(m.funder), '"},',
                '{"trait_type":"Verified","value":"', m.timestamp.toString(), '"}',
            ']}'
        ));

        return string(abi.encodePacked(
            "data:application/json;base64,",
            Base64.encode(bytes(json))
        ));
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) revert Soulbound();
        return super._update(to, tokenId, auth);
    }

    function _addrStr(address addr) internal pure returns (string memory) {
        bytes memory data = abi.encodePacked(addr);
        bytes memory hex_chars = "0123456789abcdef";
        bytes memory str = new bytes(42);
        str[0] = "0";
        str[1] = "x";
        for (uint256 i = 0; i < 20; i++) {
            str[2 + i * 2] = hex_chars[uint8(data[i] >> 4)];
            str[3 + i * 2] = hex_chars[uint8(data[i] & 0x0f)];
        }
        return string(str);
    }
}

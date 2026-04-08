// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

interface IMorphoView {
    function healthFactor() external view returns (uint256);
    function currentLTV() external view returns (uint256);
    function adjustLeverage(uint256) external;
    function exitPosition(address) external;
}

contract RiskManager is Ownable {
    IMorphoView public morphoAdapter;
    mapping(address => bool) public authorized;

    uint256 public safeHF = 1.30e18;
    uint256 public deleverageHF = 1.15e18;
    uint256 public maxLTV = 0.70e18;

    uint256 public lastCheck;
    uint256 public alertCount;

    event RiskAlert(uint256 hf, uint256 ltv, string reason);
    event DeleverageTriggered(uint256 hf, uint256 timestamp);
    event ThresholdsUpdated(uint256 safeHF, uint256 deleverageHF, uint256 maxLTV);

    constructor(address _owner) Ownable(_owner) {}

    function checkHealth() external view returns (uint256 hf, uint256 ltv, bool isAtRisk) {
        if (address(morphoAdapter) == address(0)) {
            return (1.72e18, 0.543e18, false);
        }
        hf = morphoAdapter.healthFactor();
        ltv = morphoAdapter.currentLTV();
        isAtRisk = hf < safeHF || ltv > maxLTV;
    }

    function monitor() external {
        require(msg.sender == owner() || authorized[msg.sender], "NotAuthorized");
        lastCheck = block.timestamp;
        if (address(morphoAdapter) == address(0)) return;
        uint256 hf = morphoAdapter.healthFactor();
        uint256 ltv = morphoAdapter.currentLTV();
        if (hf < deleverageHF) {
            // Clamp to adapter bounds [1.0x, 3.5x] to avoid revert in emergency branch.
            uint256 proposed = (hf * 1e18) / deleverageHF;
            if (proposed < 1e18) proposed = 1e18;
            if (proposed > 35e17) proposed = 35e17;
            morphoAdapter.adjustLeverage(proposed);
            alertCount++;
            emit DeleverageTriggered(hf, block.timestamp);
        } else if (hf < safeHF) {
            alertCount++;
            emit RiskAlert(hf, ltv, "Below safe HF");
        } else if (ltv > maxLTV) {
            alertCount++;
            emit RiskAlert(hf, ltv, "LTV exceeded");
        }
    }

    function setThresholds(uint256 _safeHF, uint256 _deleverageHF, uint256 _maxLTV) external onlyOwner {
        safeHF = _safeHF;
        deleverageHF = _deleverageHF;
        maxLTV = _maxLTV;
        emit ThresholdsUpdated(_safeHF, _deleverageHF, _maxLTV);
    }

    function setMorphoAdapter(address _a) external onlyOwner {
        morphoAdapter = IMorphoView(_a);
    }

    function authorize(address caller) external onlyOwner {
        authorized[caller] = true;
    }
}

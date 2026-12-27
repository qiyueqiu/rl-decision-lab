"""倒立摆的一个小型数值模型，供进阶第 4–7 章与摆杆复验共同使用。

只实现单摆、固定步长和每局 200 步的计分规则。为复核历史输出，初值序列、
角速度截断时机与 Gym 0.18.3 的 Pendulum-v0 对齐。来源与许可见 SOURCES.md。
"""
from hashlib import sha512
from struct import unpack
import numpy as np


class Pendulum:
    def __init__(self, seed=0):
        self.seed(seed)
        self.elapsed = 200

    def seed(self, seed):
        # 历史实验用种子的十进制写法确定两段初值。单独的随机流不影响策略。
        parts = unpack("<II", sha512(str(int(seed)).encode("ascii")).digest()[:8])
        self.rng = np.random.RandomState(list(parts) if parts[1] else [parts[0]])

    def observation(self):
        return np.array([np.cos(self.theta), np.sin(self.theta), self.speed])

    def reset(self):
        self.theta, self.speed = self.rng.uniform([-np.pi, -1.], [np.pi, 1.])
        self.elapsed = 0
        return self.observation()

    def step(self, action):
        if self.elapsed >= 200:
            raise RuntimeError("开始新一局前请调用 reset()。")
        if np.shape(action) != (1,):
            raise ValueError("输入一个力矩，例如 [0.5]。")
        torque = np.clip(action, -2., 2.)[0]
        if not np.isfinite(torque):
            raise ValueError("力矩必须是有限数。")
        angle = (self.theta + np.pi) % (2 * np.pi) - np.pi
        cost = angle**2 + .1 * self.speed**2 + .001 * torque**2
        # 先按未截断的新速度推进角度，再将传给下一步的角速度限制在 [-8, 8]。
        rate = self.speed + (-15. * np.sin(self.theta + np.pi) + 3. * torque) * .05
        self.theta += rate * .05
        self.speed = np.clip(rate, -8., 8.)
        self.elapsed += 1
        end = self.elapsed == 200
        return self.observation(), -cost, end, {"TimeLimit.truncated": True} if end else {}

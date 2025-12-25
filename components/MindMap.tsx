import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { MindMapNode } from '../types';

interface MindMapProps {
  data: MindMapNode;
}

const MindMap: React.FC<MindMapProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!data || !svgRef.current || !wrapperRef.current) return;

    // Clear previous render
    d3.select(svgRef.current).selectAll("*").remove();

    const width = wrapperRef.current.clientWidth;
    const height = 500;
    const marginTop = 40;
    const marginRight = 10;
    const marginBottom = 10;
    const marginLeft = 40;

    // Create hierarchy
    const root = d3.hierarchy(data);
    
    // Tree layout
    const dx = 40;
    const dy = width / (root.height + 1);
    const tree = d3.tree<MindMapNode>().nodeSize([dx, dy]);
    
    // Sort to make layout deterministic
    root.sort((a, b) => (a.data.name < b.data.name ? -1 : 1));
    
    tree(root);

    // Compute layout bounds
    let x0 = Infinity;
    let x1 = -Infinity;
    root.each(d => {
      if (d.x < x0) x0 = d.x;
      if (d.x > x1) x1 = d.x;
    });

    const svg = d3.select(svgRef.current)
        .attr("viewBox", [0, x0 - marginTop, width, (x1 - x0) + marginTop + marginBottom].join(" "))
        .attr("width", width)
        .attr("height", height)
        .style("max-width", "100%")
        .style("height", "auto")
        .style("font", "12px sans-serif")
        .style("user-select", "none");

    // Links
    svg.append("g")
        .attr("fill", "none")
        .attr("stroke", "#94a3b8")
        .attr("stroke-opacity", 0.6)
        .attr("stroke-width", 1.5)
      .selectAll("path")
      .data(root.links())
      .join("path")
        .attr("d", d3.linkHorizontal()
            .x(d => d.y)
            .y(d => d.x) as any);

    // Nodes
    const node = svg.append("g")
        .attr("stroke-linejoin", "round")
        .attr("stroke-width", 3)
      .selectAll("g")
      .data(root.descendants())
      .join("g")
        .attr("transform", d => `translate(${d.y},${d.x})`);

    // Node circles
    node.append("circle")
        .attr("fill", d => d.children ? "#2563eb" : "#999")
        .attr("r", 4);

    // Node text
    node.append("text")
        .attr("dy", "0.31em")
        .attr("x", d => d.children ? -6 : 6)
        .attr("text-anchor", d => d.children ? "end" : "start")
        .text(d => d.data.name)
        .clone(true).lower()
        .attr("stroke", "white");

  }, [data]);

  return (
    <div ref={wrapperRef} className="w-full border rounded-xl bg-white shadow-sm overflow-hidden p-4">
      <h3 className="text-sm font-semibold text-slate-500 mb-2 uppercase tracking-wider">本章知识导图</h3>
      <svg ref={svgRef} className="w-full h-full"></svg>
    </div>
  );
};

export default MindMap;
